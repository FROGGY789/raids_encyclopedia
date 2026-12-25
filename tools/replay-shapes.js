/* 다시보기 장판 모양 대조 (기록 없이 · 로컬 전용)
 * 사용: node tools/replay-shapes.js [공략 키 일부(쉼표로 여러 개) | all] [결과.json]
 *  - 공략 카드 3D: 장면(seq) 마다 시전 이름(cast) 과 그 장면에 나타나는 장판(sq = 장면 번호) 모양
 *  - 다시보기: 같은 이름을 다시보기가 그리는 모양 (게임 데이터 Action 모양 + 이름 표 · JamReplay._probe.shapeOf)
 *  - 둘의 종류(원 · 부채꼴 · 도넛 · 직선)가 다르면 「어긋남」 → 다시보기 규칙(replay.js 이름 표)이나 카드 중 틀린 쪽을 고친다
 *  - 이름 → 기술 번호는 한섭 게임 데이터 표(tools/data/geo-ko.json · 없으면 python3 -I tools/geo-ko-build.py 로 만듦)
 * 로컬 서버 http://127.0.0.1:8765/ 필요 (python3 -m http.server 8765 --bind 127.0.0.1)
 */
// 모양표가 브라우저에서 깨지면(따옴표 빠진 값 등) 표 전체가 안 먹음 → 먼저 확인
try { const vm = require('vm'), ctx = { window: {} }; vm.runInNewContext(require('fs').readFileSync(require('path').join(__dirname, '..', 'replay-shapes.js'), 'utf8'), ctx); if (!ctx.window.JAM_RSHAPE) throw new Error('JAM_RSHAPE 없음'); } catch (e) { console.error('replay-shapes.js 가 깨짐: ' + e.message); process.exit(3); }
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OKS = (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'data/replay-shape-ok.json'), 'utf8')); } catch (e) { return {}; } })();
// 공략 키별 「그 전투의 기술 번호」 (tools/data/replay-shape-ids.json) — 있으면 그 번호만 비교 (이름이 같은 다른 전투 번호로 「맞음」이 되지 않게)
const IDS = (() => { try { const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/replay-shape-ids.json'), 'utf8')), o = {}; Object.keys(J).forEach(k => { if (k === '_' || !Array.isArray(J[k])) return; o[k] = J[k].map(x => String(x).split('-').map(h => parseInt(h, 16))).map(([a, b]) => [a, b == null ? a : b]); }); return o; } catch (e) { return {}; } })();
const inIds = (key, id) => !IDS[key] || IDS[key].some(([a, b]) => id >= a && id <= b);
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
(async () => {
  const filt = (process.argv[2] || 'all').split(',').filter(Boolean), OUTF = process.argv[3] || '';
  const GP = path.resolve(__dirname, 'data', 'geo-ko.json');
  if (!fs.existsSync(GP)) { console.error('tools/data/geo-ko.json 없음 → python3 -I tools/geo-ko-build.py 먼저'); process.exit(2); }
  const GEO = JSON.parse(fs.readFileSync(GP, 'utf8'));
  const b = await chromium.launch(); const ctx = await b.newContext(); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await ctx.route(u => u.hostname.endsWith('workers.dev'), r => r.abort());
  await pg.addInitScript(() => { try { window.JAM_AUTH_URL = ''; sessionStorage.setItem('jamkeon.guest', '1'); sessionStorage.setItem('j7', '1'); } catch (e) {} });
  await pg.goto(BASE + 'index.html?a3ddebug'); await pg.waitForFunction(() => window.JamLater); await pg.evaluate(() => JamLater.root()); await pg.waitForFunction(() => window.JamReplay && window.JamReplay._probe && window.JamNotes && window.JamNotes.sets && window.JamNotes.sets.length > 50, null, { timeout: 30000 });
  // 1) 카드에서 (공략 · 이름 · 모양들) 뽑기
  const card = await pg.evaluate(filt => {
    const K = z => z.z === 'cone' ? 'cone' : z.z === 'donut' ? 'donut' : z.z === 'band' || z.z === 'line' || z.z === 'rect' ? 'line' : z.z === 'c' ? 'c' : z.z ? String(z.z) : '';
    const out = [];
    window.JamNotes.sets.forEach(s => { if (!(filt.includes('all') || filt.some(f => String(s.key).includes(f)))) return;
      const M = {};
      (s.PH || []).forEach(ph => (ph.cards || []).forEach((c, ci) => {
        const sq = (c.d || []).find(o => o && o.seq); const seq = sq ? sq.seq : [];
        const zones = (c.d || []).filter(o => o && o.z);
        seq.forEach((st, i) => { if (!st || !st.cast) return; const n = String(st.cast);
          const zs = zones.filter(z => z.sq === i + 1 || (Array.isArray(z.sq) && z.sq.includes(i + 1)));
          const m = M[n] || (M[n] = { n, card: {}, where: [] });
          zs.forEach(z => { const k = K(z); if (!k) return; m.card[k] = (m.card[k] || 0) + 1; if (k === 'cone' && z.w) m.card['cone' + z.w] = (m.card['cone' + z.w] || 0) + 1; });
          if (m.where.length < 3) m.where.push(ph.id + ':' + ci + ':' + (i + 1)); });
        if (c.cast && !seq.length) { const m = M[c.cast] || (M[c.cast] = { n: c.cast, card: {}, where: [] }); zones.forEach(z => { const k = K(z); if (k) m.card[k] = (m.card[k] || 0) + 1; }); if (m.where.length < 3) m.where.push(ph.id + ':' + ci); }
      }));
      out.push({ key: s.key, raid: s.raid, skills: Object.values(M) }); });
    return out; }, filt);
  // 2) 이름마다 후보 기술 번호 (적 기술 · 모양 있는 것) → 다시보기 모양
  const ids = new Set(); card.forEach(s => s.skills.forEach(m => (GEO[m.n] || []).forEach(g => ids.add(g[0]))));
  await pg.evaluate(ids => new Promise(res => { const P = window.JamReplay._probe; ids = ids.filter(x => !P.geoHas(x)); if (!ids.length) return res(); let d = false; P.geoLoad(ids, () => { d = true; res(); }); setTimeout(() => { if (!d) res(); }, 30000); }), [...ids]);
  const rows = [];
  for (const s of card) {
    const res = await pg.evaluate(([s, GEOs]) => { const P = window.JamReplay._probe, M = window.JAM_MECH, RS = window.JAM_RSHAPE || {}; P.zone(Object.keys(RS).find(k => k !== s.key && M && M.setKeyOf && M.setKeyOf(k) === s.key) || s.raid || ''); // 모양표가 지역 이름(… 토벌전)으로 적혀 있으면 그 이름으로 (실제 다시보기와 같게)
      return s.skills.map(m => { const cand = (GEOs[m.n] || []).filter(g => g[1] > 1 || g[6]); // CastType 2 이상(범위) 또는 예고 장판이 있는 것만
        const rep = {}; cand.forEach(g => { const sh = P.shapeOf(m.n, true, true, g[0]); const k = !sh ? 'null' : sh.k === 'tgt' ? 'c' : sh.k === 'line2' || sh.k === 'cross' ? 'line' : sh.k; if (k === 'tri') { rep.cone = (rep.cone || 0) + 1; rep.line = (rep.line || 0) + 1; return; } rep[k] = (rep[k] || 0) + 1; if (sh && sh.k === 'cone') rep['cone' + (sh.deg || 90)] = 1; });
        if (!cand.length) { const sh = P.shapeOf(m.n, true, true, null); const k = !sh ? 'null' : sh.k === 'tgt' ? 'c' : sh.k; rep[k + '(이름표)'] = 1; }
        return Object.assign({}, m, { rep, nCand: cand.length }); }); }, [s, Object.fromEntries(s.skills.map(m => [m.n, (GEO[m.n] || []).filter(g => inIds(s.key, g[0]))]))]);
    res.forEach(m => { const ck = Object.keys(m.card).filter(k => !/^cone\d/.test(k)), rk = Object.keys(m.rep).map(k => k.replace('(이름표)', '')).filter(k => !/^cone\d/.test(k));
      let st = 'ok';
      if (!ck.length) st = 'card-none'; // 카드에 그 장면 장판이 없음(전체 공격 · 징 · 넉백 등) — 참고만
      else if (rk.every(k => k === 'none' || k === 'null')) st = 'replay-none'; // 카드엔 장판 · 다시보기는 안 그림
      else if (!ck.some(k => rk.includes(k))) st = 'mismatch';
      if ((st === 'mismatch' || st === 'replay-none') && OKS[s.key + '|' + m.n]) st = 'checked'; // 조사해서 지금 모양이 맞다고 확인한 것 (tools/data/replay-shape-ok.json)
      rows.push({ key: s.key, raid: s.raid, n: m.n, st, card: m.card, rep: m.rep, nCand: m.nCand, where: m.where }); });
  }
  if (OUTF) fs.writeFileSync(OUTF, JSON.stringify(rows, null, 1));
  const by = {}; rows.forEach(r => { const a = by[r.key] || (by[r.key] = { raid: r.raid, ok: 0, checked: 0, mismatch: 0, 'replay-none': 0, 'card-none': 0 }); a[r.st]++; });
  console.log('공략', Object.keys(by).length, '기술', rows.length, 'errs', errs.slice(0, 3));
  Object.entries(by).forEach(([k, a]) => { if (a.mismatch || a['replay-none']) console.log(k, a.raid, '맞음', a.ok, '어긋남', a.mismatch, '다시보기 없음', a['replay-none'], '(카드 장판 없음', a['card-none'] + ')'); });
  const tot = rows.reduce((a, r) => (a[r.st] = (a[r.st] || 0) + 1, a), {}); console.log('합계', JSON.stringify(tot));
  await b.close();
})();
