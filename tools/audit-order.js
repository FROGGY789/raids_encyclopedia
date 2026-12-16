// 순서 점검: 카드의 물건(b)이 등장하는 단계 vs 글에서 처음 "생김/떨어짐/소환…" 하는 줄
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = process.argv[2];
const files = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/notes-[a-z0-9-]+\.js/g).filter((v, i, a) => a.indexOf(v) === i);
const store = {}; const ls = { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] };
const win = { localStorage: ls, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, createElement() { return { style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }; }, body: { appendChild() {} } }, addEventListener() {}, location: { hash: '', search: '' }, navigator: {} };
win.window = win; win.console = console; win.setTimeout = () => 0;
const ctx = vm.createContext(win);
const raw = [];
for (const f of files) {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); } catch (e) { console.error('load', f, e.message); }
  if (win.JamHW && !win.JamHW.__w) { const o = win.JamHW.add.bind(win.JamHW); win.JamHW.add = d => { raw.push(d); return o(d); }; win.JamHW.__w = 1; }
}
const SPAWN = /생기|생김|생겨|소환|나타|등장|떨어|솟|나옴|나오|태어|박힘|박혀|분열|분신/;
const out = [];
const seen = new Set();
raw.forEach(def => (def.PH || []).forEach(ph => (ph.cards || []).forEach((c, ci) => {
  if (!c.seq || !c.steps) return;
  const id = def.key + '/' + ph.id + ':' + ci; if (seen.has(id)) return; seen.add(id);
  const lines = c.steps.map(s => String(s).replace(/<[^>]+>/g, ''));
  const seqMap = c.seqMap || lines.map((_, i) => Math.min(c.seq.length, i + 1));
  (c.d || []).forEach(o => { if (o && typeof o.b === 'string' && /^\s*\d+\s*$/.test(o.b)) out.push(`${id} 「${c.h}」  이름이 숫자뿐: '${o.b}' → '쫄 이름 + 번호'로`); });
  const names = {};
  (c.d || []).forEach(o => { if (!o || typeof o.b !== 'string') return; const base = o.b.replace(/\s*\d+$/, ''); (names[base] = names[base] || []).push(o); });
  Object.entries(names).forEach(([nm, objs]) => { if (!nm.trim()) return;
    // 등장 시점(seq 기준 1-based, 0 = 처음부터)
    const app = objs.map(o => o.sq ? o.sq : o.step ? Math.max(0, o.step - 2) : 0);
    const minApp = Math.min(...app);
    // 이 이름이 처음 언급되는 줄과, 생김 동사와 함께 처음 나오는 줄
    let firstSpawn = -1;
    lines.forEach((l, i) => { if (firstSpawn < 0 && l.includes(nm) && SPAWN.test(l)) firstSpawn = i; });
    const firstMention = lines.findIndex(l => l.includes(nm));
    if (firstSpawn < 0) return;
    const spawnSeq = seqMap[firstSpawn];
    // 너무 일찍: 처음부터 있는데 글은 2번째 장면 이후에 생긴다고 함
    if (minApp < spawnSeq && spawnSeq >= 2 && firstMention === firstSpawn)
      out.push(`${id} 「${c.h}」  ${nm}: 그림 등장 ${minApp || '처음'} vs 글 등장 ${spawnSeq}번째 줄 → 너무 일찍\n      » ${lines[firstSpawn].slice(0,150)}`);
    if (minApp > spawnSeq)
      out.push(`${id} 「${c.h}」  ${nm}: 그림 등장 ${minApp} vs 글 등장 ${spawnSeq} → 너무 늦게\n      » ${lines[firstSpawn].slice(0,150)}`);
  });
})));
// 이어짐 점검: 앞 카드가 끝난 자리 ↔ 다음 카드 시작 자리(같은 전투 안, 카드 넘어갈 때 뚝 끊기면 안 됨)
raw.forEach(def => { const cs = []; (def.PH || []).forEach(ph => (ph.cards || []).forEach((c, ci) => { if (c.start && c.seq) cs.push([ph.id + ':' + ci, c]); }));
  const lay = c => { const a = (c.d || []).find(o => o && o.arena); return a ? a.arena + ':' + (a.w || '') + 'x' + (a.h || '') : 'round'; }; // 다른 방(경기장 모양이 바뀜) · walkIn:false = 새로 배치
  cs.forEach(([id, c], i) => { if (!i) return; if (lay(cs[i - 1][1]) !== lay(c) || c.walkIn === false) return;
    if (cs[i - 1][1].seq.some(x => x.kb)) return; // 넉백으로 끝나는 카드: JamHW.chain 이 kbEnd(밀려난 자리)로 다음 카드 시작을 맞춰 줌 → 걷기(mv)만 더하는 이 셈으로는 비교하지 않음
    const pv = cs[i - 1][1], end = Object.assign({}, pv.start, ...pv.seq.map(x => x.mv || {}));
    const far = Object.keys(c.start).filter(r => Array.isArray(end[r]) && Array.isArray(c.start[r]) && Math.hypot(end[r][0] - c.start[r][0], end[r][1] - c.start[r][1]) > 12);
    if (far.length) out.push(`${def.key}/${id} 「${c.h}」  앞 카드 끝 자리와 시작 자리가 다름(${far.join(' ')}) → 뚝 끊김`); }); });
// gq 점검(17-d P4): 유닛이 사라진(gq) 뒤 단계에서 그 유닛이 기술을 쓰거나(by) 움직이거나(bm · dash) 글에서 처치되면 → gq 가 한 칸 이상 이름
// (도우미가 o 를 펼친 뒤 G(o.gq) 로 한 번 더 1 을 빼면 생기기 쉬움 · 아래 도우미 점검 참고)
const KILL = /처치|쓰러|격파|잡으|잡고|잡기|잡음|죽이|파괴|부숨|부수/;
raw.forEach(def => (def.PH || []).forEach(ph => (ph.cards || []).forEach((c, ci) => {
  if (!c.seq || !Array.isArray(c.d)) return;
  const id = def.key + '/' + ph.id + ':' + ci, lines = (c.steps || []).map(s => String(s).replace(/<[^>]+>/g, ''));
  const seqMap = c.seqMap || lines.map((_, i) => Math.min(c.seq.length, i + 1));
  c.d.forEach(o => { if (!o || typeof o.b !== 'string' || o.gq == null || o.gq === false) return; const gq = +o.gq, nm = o.b.replace(/#\d+$/, ''); if (!(gq >= 0) || !nm.trim()) return;
    // 같은 이름의 다른 개체가 그 단계에 살아 있으면(교대 · 분신) 넘어감
    const alive = (n, exact) => c.d.some(x => x && x !== o && typeof x.b === 'string' && (exact ? x.b === o.b : x.b.replace(/#\d+$/, '') === nm) && !(x.sq > n) && (x.gq == null || x.gq === false || +x.gq >= n));
    const uses = []; c.seq.forEach((s, j) => { if (!s || j + 1 <= gq) return; const n = j + 1;
      if ((s.by === nm || s.by === o.b) && !alive(n)) uses.push(n + '번 시전');
      [s.bm, s.dash].forEach(m => { if (m && typeof m === 'object' && m[o.b] && !alive(n, 1)) uses.push(n + '번 움직임'); }); });
    if (uses.length) out.push(`${id} 「${c.h}」  ${o.b}: gq ${gq} 뒤에도 씀(${uses.slice(0, 3).join(' · ')}) → gq 가 이름`);
    if (o.out) return; // 쓰러지지 않고 사라지는 것은 처치 단계 점검 안 함
    const kl = lines.findIndex(l => l.includes(nm) && KILL.test(l)); if (kl < 0) return; const ks = seqMap[kl];
    if (ks != null && gq < ks) out.push(`${id} 「${c.h}」  ${o.b}: 사라짐 gq ${gq} < 처치 단계 ${ks} → 공격받는 중에 먼저 사라짐`); });
})));
// 도우미 점검: notes-*.js 에서 o 를 펼친 다음 G(o.gq) 를 또 적용하는 도우미(U 등) → 호출 쪽 gq 는 「단계 번호(1=배치)」 뜻이어야 함. 목록만 알림
files.forEach(f => { let src = ''; try { src = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return; }
  src.split('\n').forEach((l, i) => { const m = /const\s+(\w+)\s*=\s*\([^)]*\)\s*=>.*Object\.assign\([^;]*\bo\b\s*,\s*G\(o\.gq\)\)/.exec(l); if (m && /^\s*const G = gq => gq \? \{ gq: gq - 1 \}/m.test(src))
    console.error(`helper ${f}:${i + 1} ${m[1]}() → gq 에서 1 을 뺌(단계 번호 뜻) · 이미 seq 번호로 준 gq 는 한 칸 일찍 사라짐`); }); });
console.log(out.join('\n') || 'OK'); console.error('cards', seen.size, 'defs', raw.length);
