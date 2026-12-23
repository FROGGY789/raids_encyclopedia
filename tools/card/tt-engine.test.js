/* 규칙 판정 시험 — node tools/card/tt-engine.test.js
 * 1) 규칙마다 손으로 푼 판 · 2) 느리지만 단순하게 따로 쓴 판정기와 무작위 판 비교 */
const T = require('../../book-card-learn.js'), assert = require('assert');
let n = 0; const t = (name, f) => { f(); n++; console.log('통과', name); };
const c = (u, r, d, l, ty) => ({ n: [u, r, d, l], t: ty || 0 });
const kinds = o => o.map(x => x.p + x.k).sort().join(' ');
const set = (r, cells) => { const s = T.fresh(r); cells.forEach(([p, k, o]) => { s.b[p] = { c: k, o }; }); return s; };
t('기본: 큰 숫자만 뒤집음 · 같으면 그대로 · 내 카드는 안 셈', () => {
  const s = set([], [[1, c(1, 1, 4, 1), 2], [3, c(1, 5, 1, 1), 2], [5, c(1, 1, 1, 9), 2], [7, c(1, 1, 1, 1), 1]]);
  assert.equal(kinds(T.place(s, 4, c(5, 8, 9, 5), 1)), '1basic'); assert.equal(s.b[3].o, 2); assert.equal(s.b[5].o, 2);
});
t('기본: 뒤집힌 카드가 연쇄하지 않음', () => { const s = set([], [[1, c(1, 9, 1, 9), 2], [0, c(1, 1, 1, 1), 2], [2, c(1, 1, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(5, 1, 1, 1), 1)), '1basic'); });
t('동수: 두 면이 같으면 둘 다', () => { const s = set([4], [[1, c(1, 1, 7, 1), 2], [3, c(1, 3, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(7, 1, 1, 3), 1)), '1same 3same'); });
t('동수: 한 면만 같으면 안 됨', () => { const s = set([4], [[1, c(1, 1, 7, 1), 2], [3, c(1, 4, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(7, 1, 1, 3), 1)), ''); });
t('동수: 한쪽이 내 카드여도 짝으로 셈', () => { const s = set([4], [[1, c(1, 1, 7, 1), 1], [3, c(1, 3, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(7, 1, 1, 3), 1)), '3same'); });
t('합산: 3+4 = 2+5', () => { const s = set([6], [[1, c(1, 1, 4, 1), 2], [3, c(1, 5, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(3, 1, 1, 2), 1)), '1plus 3plus'); });
t('합산: 합이 다르면 숫자 비교만', () => { const s = set([6], [[1, c(1, 1, 4, 1), 2], [3, c(1, 5, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(5, 1, 1, 2), 1)), '1basic'); });
t('연쇄: 동수로 잡은 카드가 옆의 약한 카드까지', () => { const s = set([4], [[1, c(1, 9, 7, 1), 2], [3, c(1, 3, 1, 1), 2], [2, c(1, 1, 1, 2), 2]]); assert.equal(kinds(T.place(s, 4, c(7, 1, 1, 3), 1)), '1same 2combo 3same'); });
t('연쇄의 연쇄', () => { const s = set([4], [[1, c(1, 9, 7, 1), 2], [3, c(1, 3, 1, 1), 2], [2, c(1, 1, 8, 2), 2], [5, c(3, 1, 1, 6), 2]]); const o = T.place(s, 4, c(7, 6, 1, 3), 1); assert.ok(o.length === 4 || o.length === 3); assert.equal(s.b[5].o, 1); });
t('역전: 작은 숫자가 이김', () => { const s = set([10], [[1, c(1, 1, 9, 1), 2], [3, c(1, 2, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(3, 1, 1, 3), 1)), '1basic'); });
t('에이스 약화: 1 이 A 를 · A 도 여전히 1 을', () => { let s = set([11], [[1, c(1, 1, 10, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(1, 1, 1, 1), 1)), '1basic'); s = set([11], [[1, c(1, 1, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(10, 1, 1, 1), 1)), '1basic'); s = set([11], [[1, c(1, 1, 10, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(2, 1, 1, 1), 1)), ''); });
t('역전 + 에이스 약화: A 가 1 을 잡음', () => { let s = set([10, 11], [[1, c(1, 1, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(10, 1, 1, 1), 1)), '1basic'); s = set([10, 11], [[1, c(1, 1, 1, 1), 2]]); assert.equal(kinds(T.place(s, 4, c(9, 1, 1, 1), 1)), ''); });
t('유형 강화: 깔린 장수만큼 +1 · 놓는 순간에는 앞서 깔린 것만', () => { const s = T.fresh([12]); T.place(s, 0, c(1, 5, 1, 1, 1), 1); assert.equal(s.tm[1], 1); T.place(s, 8, c(1, 1, 1, 1, 1), 2); assert.equal(s.tm[1], 2); assert.equal(T.val(s, s.b[0].c, 1), 7); assert.equal(T.val(s, c(9, 9, 9, 9, 1), 0), 10); assert.equal(T.val(s, c(4, 4, 4, 4, 2), 0), 4); });
t('유형 약화: 1 밑으로는 안 내려감', () => { const s = T.fresh([13]); for (let i = 0; i < 3; i++) T.place(s, i, c(2, 5, 5, 5, 3), 1); assert.equal(T.val(s, c(2, 5, 9, 1, 3), 0), 1); assert.equal(T.val(s, c(2, 5, 9, 1, 3), 2), 6); });
t('유형 없는 카드는 그대로', () => { const s = T.fresh([12]); T.place(s, 0, c(1, 1, 1, 1, 0), 1); assert.deepEqual(s.tm, [0, 0, 0, 0, 0]); });
t('점수는 늘 합이 10', () => { const s = T.fresh([]); const a = [c(1, 1, 1, 1)], b = []; for (let i = 0; i < 9; i++) T.place(s, i, c(1, 1, 1, 1), i % 2 ? 1 : 2); assert.deepEqual(T.score(s, a, b), [5, 5]); });
t('덱 제한', () => { assert.equal(T.deckOk([5, 4, 3, 3, 3]), ''); assert.equal(T.deckOk([4, 4, 3, 2, 1]), ''); assert.notEqual(T.deckOk([5, 4, 4, 1, 1]), ''); assert.notEqual(T.deckOk([5, 5, 1, 1, 1]), ''); assert.notEqual(T.deckOk([3, 3, 3, 3]), ''); assert.notEqual(T.deckOk([1, 1, 1, 1, 1], [1, 1, 2, 3, 4]), ''); });
// ---- 따로 쓴 단순 판정기 (줄 · 칸 좌표로 셈)
function slow(board, tm, R, p, card, own) {
  const at = (x, y) => x < 0 || y < 0 || x > 2 || y > 2 ? null : y * 3 + x, B = board.map(z => z && { ...z }); B[p] = { c: card, o: own };
  const v = (k, d) => Math.max(1, Math.min(10, k.n[d] + (k.t ? tm[k.t] : 0)));
  const win = (a, b) => { if (R.has(10)) { if (R.has(11) && a === 10 && b === 1) return true; return a < b; } if (R.has(11) && a === 1 && b === 10) return true; return a > b; };
  const around = q => { const x = q % 3, y = (q - x) / 3; return [[0, at(x, y - 1), 2], [1, at(x + 1, y), 3], [2, at(x, y + 1), 0], [3, at(x - 1, y), 1]].filter(z => z[1] !== null && B[z[1]]); };
  const before = B.map(z => z && z.o), A = around(p).map(([d, q, e]) => ({ q, a: v(card, d), b: v(B[q].c, e) })); let sp = new Set();
  if (R.has(4) && A.filter(z => z.a === z.b).length > 1) A.filter(z => z.a === z.b).forEach(z => sp.add(z.q));
  if (R.has(6)) for (const x of A) for (const y of A) if (x.q !== y.q && x.a + x.b === y.a + y.b) { sp.add(x.q); sp.add(y.q); }
  let wave = [...sp].filter(q => before[q] !== own); wave.forEach(q => { B[q].o = own; });
  A.forEach(z => { if (B[z.q].o !== own && win(z.a, z.b)) B[z.q].o = own; });
  while (wave.length) { const nx = []; for (const q of wave) for (const [d, r, e] of around(q)) if (B[r].o !== own && win(v(B[q].c, d), v(B[r].c, e))) { B[r].o = own; nx.push(r); } wave = nx; }
  return B.map(z => z ? z.o : 0).join('');
}
let sd = 7; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, ri = k => Math.floor(rnd() * k);
t('무작위 판 60,000수: 따로 쓴 판정기와 모두 같음', () => {
  let m = 0, sp = 0, cb = 0; while (m < 60000) {
    const R = [4, 6, 10, 11, 12, 13].filter(() => rnd() < .4), s = T.fresh(R), ord = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => rnd() - .5);
    ord.forEach((p, i) => { const k = c(1 + ri(10), 1 + ri(10), 1 + ri(10), 1 + ri(10), ri(5)), own = 1 + i % 2, want = slow(s.b, s.tm, s.r, p, k, own); const o = T.place(s, p, k, own); assert.equal(s.b.map(z => z ? z.o : 0).join(''), want, JSON.stringify(R)); m++; if (o.some(z => z.k === 'same' || z.k === 'plus')) sp++; if (o.some(z => z.k === 'combo')) cb++; });
  } console.log('   수', m, '· 동수/합산이 터진 수', sp, '· 연쇄가 난 수', cb);
});
console.log('모두 통과', n);
