/* sim.js — 덱 추천 + 상대마다 모의 대결 승률 → sim.json   (node tools/card/sim.js <폴더> 0~3 [밀리초] · 끝에 node tools/card/sim.js <폴더> npc)
 * 가정: 나 = 뒤집기 · 약한 면 숨기기 · (모두 공개일 때) 상대 다음 수까지 보는 수 / 상대 = 그 자리에서 가장 많이 뒤집는 수 · 상대 덱 = 늘 쓰는 카드 + 바뀌는 카드 중 무작위 · 유행 규칙 없음 · 선공은 반반
 * 실제 상대가 두는 방식은 공개된 자료가 없어 「모의 대결 참고값」으로만 쓴다. */
const D0 = process.argv.splice(2, 1)[0]; const fs = require('fs'), T = require('../../book-card-learn.js'), J = JSON.parse(fs.readFileSync(D0 + '/triad.json'));
let sd = 20261223 + (+process.argv[4] || 0) * 7919; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, ri = k => Math.floor(rnd() * k);
const C = {}; J.cards.forEach(c => C[c[0]] = { id: c[0], n: c[3], t: c[4], s: c[2], nm: c[1], src: c[9] });
const N = {}; J.npcs.forEach(n => N[n[0]] = n); const QL = q => J.ref.q[q][1];
const need = n => n[11].length ? Math.max(...n[11].map(QL)) : 0;
function match(deck, npc, lvMe) {
  let R = npc[7].slice(); R = R.map(r => { while (r === 1) { r = 2 + ri(14); if ([7, 15].includes(r)) r = 1; } return r; });
  const h = deck.map(i => C[i]); let foe = npc[13].slice(), v = npc[14].slice(); while (foe.length < 5) foe.push(v.splice(ri(v.length), 1)[0]);
  if (!R.includes(8)) foe.sort(() => rnd() - .5); foe = foe.map(i => C[i]); const my = h.slice();
  if (R.includes(14)) { const a = ri(5), b = ri(5); [my[a], foe[b]] = [foe[b], my[a]]; }
  return T.play(my, foe, R, 1 + ri(2), lvMe, 1, rnd, R.includes(2));
}
const rate = (deck, npcs, g) => { let w = 0; npcs.forEach(n => { for (let i = 0; i < g; i++) if (match(deck, n, 2) > 0) w++; }); return w / npcs.length / g; };
const ok = d => !T.deckOk(d.map(i => C[i].s), d);
function best(pool, npcs, ms, from) {
  pool = pool.slice().sort((a, b) => C[b].n.reduce((x, y) => x + y) - C[a].n.reduce((x, y) => x + y)); const t0 = Date.now();
  let B = []; // 별 제한 안에서 숫자 합이 큰 순으로 시작
  for (const i of pool) if (B.length < 5 && T.deckOk([...B, i].map(x => C[x].s).concat(Array(4 - B.length).fill(1))) === '') B.push(i);
  if (from) B = from.slice(); let bs = rate(B, npcs, 30), k = 0; const top = pool.filter(i => C[i].s >= 2 || pool.length < 40).slice(0, 60);
  while (Date.now() - t0 < ms) { const d = B.slice(); d[ri(5)] = top[ri(top.length)]; if (!ok(d)) continue; k++; const s = rate(d, npcs, 5); if (s > bs - .03) { const s2 = rate(d, npcs, 40); if (s2 > bs + .004) { B = d; bs = s2; } } }
  return [B, k];
}
const canBuy = (c, mx) => c.src.some(s => s[0] === 'm' && s[1] <= mx);
const fromN = (c, f) => c.src.some(s => s[0] === 'n' && f(N[s[1]])), quest = c => c.src.some(s => s[0] === 'q' && s[1] === 65973);
const all = Object.values(C), ids = f => all.filter(f).map(c => c.id);
const P = [
  ['첫날 덱', '선행 퀘스트 없는 상대 · 참가비 20 이하에서 얻는 카드만', ids(c => c.s <= 3 && (quest(c) || fromN(c, n => !n[11].length && n[9] <= 20))), J.npcs.filter(n => !n[11].length && n[9] <= 25)],
  ['레벨 50 덱', '선행 퀘스트 없는 상대 전부 + 1만 MGP 이하 교환', ids(c => quest(c) || fromN(c, n => !n[11].length) || canBuy(c, 10000)), J.npcs.filter(n => need(n) <= 50)],
  ['레벨 60 덱', '레벨 60까지 만나는 상대 + 3만 MGP 이하 교환', ids(c => quest(c) || fromN(c, n => need(n) <= 60) || canBuy(c, 30000)), J.npcs.filter(n => need(n) <= 70)],
  ['레벨 100 덱', '모든 상대 + 모든 MGP 교환 (임무 · 업적 카드 없이)', ids(c => fromN(c, () => 1) || canBuy(c, 1e7)), J.npcs],
];
const only = process.argv[2]; let out = { decks: [], npc: {} };
const ms = +(process.argv[3] || 25000), f = D0 + '/sim.json'; if (fs.existsSync(f)) out = JSON.parse(fs.readFileSync(f));
if (only === 'npc') { const g = 200; J.npcs.forEach(n => { out.npc[n[0]] = out.decks.map(d => Math.round(rate(d.ids, [n], g) * 100)); }); out.games = g; }
else { const [nm, how, pool, foes] = P[+only]; const [d, k] = best(pool, foes, ms, out.decks[+only] && process.argv[4] ? out.decks[+only].ids : null); out.decks[+only] = { nm, how, ids: d, names: d.map(i => C[i].nm), pool: pool.length, foes: foes.length, rate: Math.round(rate(d, foes, 60) * 100), tried: k }; console.log(out.decks[+only]); }
fs.writeFileSync(f, JSON.stringify(out));
