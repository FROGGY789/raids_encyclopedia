/* 잠수함 제작 표의 규칙 — 서버(live)와 화면(sub-make.js)이 똑같이 씀 (화면 쪽은 복사본 · live/test/core.test.mjs 가 같은지 확인)
 *  S = { p: { 부품: 개수 }, a: { 재료: [{ i: 줄 번호, w: 담당자, d: 금고에 넣은 개수 }] }, h: { 재료: 'b' = 사기 } }
 *  op: { o: 'p', i, d: ±개수 } · { o: 'w', i, k: 줄 번호 | 0 = 새 줄, c: 지금 줄 수, w: 이름 } · { o: 'd', i, k, v } · { o: 'h', i, h: 'b' | '' } · { o: 'clr' }
 *  돌려주는 값: 바뀐 것만 { p?, a?, h? } · 못 하면 { e: 까닭 } */
/*core*/
const smInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const smName = w => String(w == null ? '' : w).replace(/[\u0000-\u001f<>"&]/g, '').trim().slice(0, 16);
const smNew = () => ({ p: {}, a: {}, h: {} });
function smOp(S, op) {
  if (!op || typeof op !== 'object') return { e: 'bad' };
  if (op.o === 'clr') { const c = { p: {}, a: {}, h: {} }; for (const f of ['p', 'a', 'h']) for (const i in S[f]) { c[f][i] = null; delete S[f][i]; } return c; }
  const i = op.i; if (!smInt(i, 1, 9999999)) return { e: 'bad' };
  if (op.o === 'p') {
    if (!smInt(op.d, -99, 99) || !op.d) return { e: 'bad' };
    if (!S.p[i] && Object.keys(S.p).length >= 60) return { e: 'many' };
    const n = Math.max(0, Math.min(99, (S.p[i] || 0) + op.d)); if (n) S.p[i] = n; else delete S.p[i];
    return { p: { [i]: n || null } };
  }
  if (op.o === 'h') { if (op.h === 'b') { if (!S.h[i] && Object.keys(S.h).length >= 400) return { e: 'many' }; S.h[i] = 'b'; } else delete S.h[i]; return { h: { [i]: S.h[i] || null } }; }
  if (op.o === 'w') {
    const w = smName(op.w), L = S.a[i] || [];
    if (!op.k) {
      if (!w) return { e: 'bad' };
      if (op.c !== L.length) return { e: 'taken', a: { [i]: L.length ? L : null } }; // 그 사이 다른 사람이 먼저 맡음
      if (L.length >= 9 || (!S.a[i] && Object.keys(S.a).length >= 400)) return { e: 'many' };
      S.a[i] = L.concat({ i: L.reduce((m, x) => Math.max(m, x.i), 0) + 1, w, d: 0 });
    } else {
      const x = L.find(x => x.i === op.k); if (!x) return { e: 'gone', a: { [i]: L.length ? L : null } };
      if (w) x.w = w; else if (x.d) x.w = ''; else { S.a[i] = L.filter(y => y !== x); if (!S.a[i].length) delete S.a[i]; } // 넣은 개수가 있으면 개수는 남김
    }
    return { a: { [i]: S.a[i] || null } };
  }
  if (op.o === 'd') {
    if (!smInt(op.v, 0, 99999)) return { e: 'bad' };
    const x = (S.a[i] || []).find(x => x.i === op.k); if (!x) return { e: 'gone', a: { [i]: S.a[i] || null } };
    x.d = op.v; if (!x.w && !x.d) { S.a[i] = S.a[i].filter(y => y !== x); if (!S.a[i].length) delete S.a[i]; }
    return { a: { [i]: S.a[i] || null } };
  }
  return { e: 'bad' };
}
/*/core*/
export { smInt, smName, smNew, smOp };
