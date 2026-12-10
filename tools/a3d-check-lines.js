// 줄 ↔ 장면 점검: a3d-dump-all.js 결과에서 seqMap 이 있는 카드마다
//  (A) 줄 i 가 걸린 장면(lineStep) = seqMap[i] 번째 동작 장면(같은 장면에 줄이 여럿이면 그 줄의 강조 장면)
//  (C) 강조 장면이 seqMap 이 가리키는 동작 뒤에 붙었는지
//  (B) 장면 k 에서 켜지는 줄(lineOn) = 그 기대값으로 다시 계산한 줄
// usage: node tools/a3d-check-lines.js <dump.json>
const d = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
let cards = 0, bad = 0; const out = [];
for (const [id, v] of Object.entries(d)) {
  if (!v.seqMap || !v.sqi || !v.lineStep) continue; cards++;
  const maxS = Math.max(0, ...v.sqi.filter(x => x != null));
  const stepOfSq = q => { if (q == null) return null; q = Math.max(0, Math.min(maxS, q)); if (q === 0) return v.FIRST_SEQ - 1; return v.sqi.indexOf(q); };
  const exp = v.lineStep.map((_, i) => { const e = v.emph.indexOf(i); return e >= 0 ? e : stepOfSq(v.seqMap[i]); });
  const errs = [];
  exp.forEach((k, i) => { if (k != null && k !== v.lineStep[i]) errs.push(`line ${i} → step ${v.lineStep[i]} (want ${k}, seqMap ${v.seqMap[i]})`); });
  // (C) 강조 장면은 바로 앞 진짜 동작 장면의 복사 → 그 동작 번호가 seqMap 과 같아야 함 (끼워 넣는 위치가 밀리지 않았는지)
  v.lineStep.forEach((k, i) => { if (v.names[k] !== '강조') return; let j = k; while (j > 0 && v.names[j] === '강조') j--;
    const q = v.sqi[j] != null ? v.sqi[j] : 0, want = Math.max(0, Math.min(maxS, v.seqMap[i] || 0)); if (q !== want) errs.push(`line ${i} emph scene ${k} copies seq ${q} (want ${want})`); });
  for (let k = 0; k < v.n; k++) {
    let on = exp.findIndex(x => x === k); if (on < 0) exp.forEach((x, i) => { if (x != null && x <= k) on = i; });
    if (on !== v.lineOn[k]) errs.push(`scene ${k} shows line ${v.lineOn[k]} (want ${on})`);
  }
  if (errs.length) { bad++; out.push(id + '  ' + errs.join(' | ')); }
}
console.log(out.join('\n')); console.log(`seqMap cards ${cards}, mismatched ${bad}`);
