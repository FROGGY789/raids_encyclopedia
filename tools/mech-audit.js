/* 기믹 실수 판정 점검 리포트 (로컬 전용 · 결과 파일은 올리지 않음)
 * 사용: node tools/mech-audit.js <ACT 요약 폴더(월별 하위 폴더)> [결과.json]
 * 기술마다 성격(k)·출처(src)·실수/확인 필요/정상 수 · 한 판에 파티 절반 이상이 실수 판정된 횟수(sus = 판정 의심)를 뽑음 */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:')) return r.continue(); if (/raids\.json/.test(u)) return r.fulfill({ path: path.resolve(__dirname, '..', 'raids.json') }); return r.abort(); });
  await pg.goto('file://' + path.resolve(__dirname, '..', 'index.html')); await pg.waitForTimeout(2000);
  await pg.evaluate(r => { window.JAM_RAIDS = window.JAM_RAIDS && window.JAM_RAIDS.length ? window.JAM_RAIDS : r; }, require(path.resolve(__dirname, '..', 'raids.json')));
  const D = process.argv[2], files = [];
  for (const m of fs.readdirSync(D)) for (const f of fs.readdirSync(path.join(D, m))) if (f.startsWith('act-')) files.push(path.join(D, m, f));
  const OUT = {};
  for (const pass of [1, 2]) for (const f of files) {
    const s = JSON.parse(fs.readFileSync(f));
    const r = await pg.evaluate(([s, pass]) => { try { window.JamActFight.clean(s); } catch (e) { } const CL = JAM_MECH.clustersOf(s); if (pass === 1) return null;
      const z = s.zone && s.zone.name, o = {};
      CL.forEach(c => { const k = z + '|' + c.n, x = o[k] || (o[k] = { z, n: c.n, k: '', src: '', why: '', occ: 0, frac: 0, miss: 0, q: 0, ok: 0, who: {} , ex: [] });
        x.occ++; x.frac += c.alive ? c.hit / c.alive : 0; c.v.forEach((v, id) => { x[v.v]++; x.k = v.k; x.src = v.src; if (v.v === 'miss') { x.who[id] = 1; if (x.ex.length < 2) x.ex.push(v.why); } }); });
      const P = (s.players || []).length; Object.values(o).forEach(x => { x.sus = Object.keys(x.who).length >= Math.ceil(P / 2) && P >= 4 ? 1 : 0; }); return o; }, [s, pass]);
    if (r) Object.entries(r).forEach(([k, x]) => { const y = OUT[k] || (OUT[k] = { ...x, who: {}, fights: 0, ex: [] }); if (y !== x && OUT[k].fights) { y.occ += x.occ; y.frac += x.frac; y.miss += x.miss; y.q += x.q; y.ok += x.ok; } y.fights++; y.sus = (y.sus || 0) + (y === x ? 0 : x.sus); Object.assign(y.who, x.who); x.ex.forEach(e => y.ex.length < 2 && y.ex.push(e)); y.k = x.k; y.src = x.src; });
  }
  fs.writeFileSync(process.argv[3] || 'mech-audit.json', JSON.stringify(OUT));
  console.log('files', files.length, 'skills', Object.keys(OUT).length, 'errs', errs.slice(0, 3)); await b.close();
})();
