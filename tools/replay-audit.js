/* 다시보기 장판 채점 (로컬 전용 · 결과 파일은 올리지 않음 · 플레이어 이름은 남기지 않음)
 * 사용: node tools/replay-audit.js <ACT 요약 폴더(월별 하위 폴더)> [결과.json] [존 이름 일부(쉼표로 여러 개)]
 *  - 로컬 서버 http://127.0.0.1:8765/ 에서 index.html 을 열고 다시보기 코드(JamReplay._probe)로 장판을 그대로 계산
 *  - 맞은 사람(er 한 줄 = 한 사람) 이 같은 기술의 그려진 장판 안에 있었나 → hitIn
 *  - 그려진 장판 안에 서 있었는데 안 맞은 사람 → falseIn (살아 있는 파티원만)
 *  - 기술마다 일치율 = hitIn / (hit + falseIn) · 95% 미만이면 고칠 목록
 */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8765/';
const SCOPE = /극|진 |귀신|투신|선왕|스사노오|바하무트|차원의 틈|알렉산더|절 |알테마 웨폰|토벌전|섬멸전|파괴작전/;
(async () => {
  const D = process.argv[2], OUTF = process.argv[3] || 'replay-audit.json', ONLY = (process.argv[4] || '').split(',').filter(Boolean);
  const files = []; for (const m of fs.readdirSync(D)) { const dd = path.join(D, m); if (!fs.statSync(dd).isDirectory()) continue; for (const f of fs.readdirSync(dd)) if (f.startsWith('act-')) files.push(path.join(dd, f)); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await ctx.route(u => u.hostname.endsWith('workers.dev'), r => r.abort());
  await pg.addInitScript(() => { try { window.JAM_AUTH_URL = ''; sessionStorage.setItem('jamkeon.guest', '1'); sessionStorage.setItem('j7', '1'); } catch (e) {} });
  await pg.goto(BASE + 'index.html'); await pg.waitForFunction(() => window.JamReplay && window.JamReplay._probe, null, { timeout: 30000 });
  const OUT = {}; let nF = 0;
  for (const f of files) {
    const s = JSON.parse(fs.readFileSync(f)); const z = (s.zone && s.zone.name) || '';
    if (!s.er || !s.er.length || !s.pos) continue;
    if (ONLY.length ? !ONLY.some(o => z.includes(o)) : !SCOPE.test(z)) continue;
    nF++; if (nF % 10 === 0) console.error('..', nF, z);
    // 게임 데이터 모양 받기 (기다림)
    await pg.evaluate(ids => new Promise(res => { const P = window.JamReplay._probe; ids = ids.filter(x => !P.geoHas(x)); if (!ids.length) return res(); let done = false; P.geoLoad(ids, () => { done = true; res(); }); setTimeout(() => { if (!done) res(); }, 15000); }), [...new Set([...(s.er || []).map(r => r[8]), ...(s.ec || []).map(c => c[8])].filter(Boolean))]);
    const r = await pg.evaluate(s => {
      const R = window.JamReplay, P = R._probe, z = (s.zone && s.zone.name) || '';
      const ENI = new Set((s.enemies || []).map(e => String(e.id))), raw = JSON.parse(JSON.stringify(s.er || [])).filter(r => ENI.has(String(r[2])) || !/^1/.test(String(r[2]))).filter(r => !/^(빛의 치유|빛의 속삭임|수호의 빛|요정의 광휘|요정의 빛|광휘의 속삭임|세라핌의 보호|위안)$/.test(r[1]));
      P.zone(z); const Dp = R.prep(s); if (!Dp) return null;
      const bossId = Dp.boss && Dp.boss.id, helper = id => !bossId || id !== bossId, pos = Dp.pos;
      const pAt = (id, t) => { const L = pos[id]; if (!L || !L.length) return null; return P.at(L, t); };
      const PLid = Dp.PL.map(p => String(p.id)), deadAt = (id, t) => Dp.deaths.some(d => d.id === id && d.t <= t && t < d.rv);
      // 그려지는 장판 (다시보기 drawReal 과 같은 규칙)
      const shapes = [];
      Dp.er.forEach(r => { const sh = P.fanW(r[1], r[0], P.shapeOf(r[1], helper(r[2]), !!r[6], r[8])); if (!sh || sh.k === 'none') return;
        let x = r[3], y = r[4]; if (sh.k === 'tgt') { const q = r[6] ? pAt(r[6], r[0]) : null; if (q) { x = q[1]; y = q[2]; } }
        shapes.push({ t: r[0], n: r[1], sh, x, y, h: r[5] }); });
      const inside = (S, px, py, pad) => { const dx = px - S.x, dy = py - S.y, sh = S.sh, fx = Math.sin(S.h), fy = Math.cos(S.h);
        const along = dx * fx + dy * fy, side = -dx * fy + dy * fx, d = Math.hypot(dx, dy);
        if (sh.k === 'c' || sh.k === 'tgt') return d <= sh.r + pad;
        if (sh.k === 'donut') return d <= sh.ro + pad && d >= sh.ri - pad;
        if (sh.k === 'line') return along >= -pad && along <= sh.l + pad && Math.abs(side) <= sh.w / 2 + pad;
        if (sh.k === 'line2') return Math.abs(along) <= sh.l + pad && Math.abs(side) <= sh.w / 2 + pad;
        if (sh.k === 'cross') return (Math.abs(along) <= sh.l + pad && Math.abs(side) <= sh.w / 2 + pad) || (Math.abs(side) <= sh.l + pad && Math.abs(along) <= sh.w / 2 + pad);
        if (sh.k === 'cone') { if (d > sh.r + pad) return false; if (d < pad + 0.5) return true; let a = Math.atan2(side, along); return Math.abs(a) <= sh.deg * Math.PI / 360 + pad / Math.max(d, 1); }
        return false; };
      const o = {};
      const rec = n => o[n] || (o[n] = { n, k: '', hit: 0, hitIn: 0, noShape: 0, falseIn: 0, ex: [] });
      const PAD = 1.0; // 사람 크기·기록 오차
      // 1) 맞은 사람
      raw.forEach(r => { const tg = String(r[6] || ''); if (!PLid.includes(tg)) return; const n = r[1]; if (/^(공격|attack)$/i.test(n)) return;
        const near = shapes.filter(S => S.n === n && Math.abs(S.t - r[0]) <= 1600); const x = rec(n); x.hit++;
        if (!near.length) { const sh0 = P.shapeOf(n, helper(r[2]), !!r[6], r[8]); if (sh0 && sh0.k === 'none') { x.hitIn++; x.k = 'none'; return; } x.noShape++; if (x.ex.length < 3) x.ex.push(['noShape', r[0]]); return; }
        x.k = near[0].sh.k; const q = pAt(tg, r[0]); if (!q) { x.hitIn++; return; }
        if (near.some(S => inside(S, q[1], q[2], PAD))) x.hitIn++; else if (x.ex.length < 3) x.ex.push(['out', r[0], Math.round(q[1] * 10) / 10, Math.round(q[2] * 10) / 10]); });
      // 2) 장판 안에 있었는데 안 맞은 사람 (같은 이름 1.6초 묶음 기준)
      const seenG = new Set();
      shapes.forEach(S => { const g = S.n + '@' + Math.round(S.t / 1600); if (seenG.has(g)) return; seenG.add(g);
        const grp = shapes.filter(T => T.n === S.n && Math.abs(T.t - S.t) <= 1600), hitIds = new Set(raw.filter(r => r[1] === S.n && Math.abs(r[0] - S.t) <= 2500).map(r => String(r[6])));
        PLid.forEach(id => { if (hitIds.has(id) || deadAt(id, S.t)) return; const q = pAt(id, S.t); if (!q || q[4] === 0) return;
          if (grp.some(T => inside(T, q[1], q[2], -0.5))) { const x = rec(S.n); x.falseIn++; if (x.ex.length < 3) x.ex.push(['falseIn', S.t]); } }); });
      return o;
    }, s);
    if (!r) continue;
    Object.values(r).forEach(x => { const k = z + '|' + x.n, y = OUT[k] || (OUT[k] = { z, n: x.n, k: x.k, hit: 0, hitIn: 0, noShape: 0, falseIn: 0, fights: 0, ex: [] });
      y.k = y.k || x.k; y.hit += x.hit; y.hitIn += x.hitIn; y.noShape += x.noShape; y.falseIn += x.falseIn; y.fights++; x.ex.forEach(e => { if (y.ex.length < 4) y.ex.push([path.basename(f), ...e]); }); });
  }
  const rows = Object.values(OUT).map(x => Object.assign(x, { acc: x.hit + x.falseIn ? Math.round(x.hitIn / (x.hit + x.falseIn) * 1000) / 10 : 100 }));
  fs.writeFileSync(OUTF, JSON.stringify(rows, null, 1));
  const Z = {}; rows.forEach(x => { const a = Z[x.z] || (Z[x.z] = { hit: 0, ok: 0, fi: 0, bad: 0, n: 0 }); a.hit += x.hit; a.ok += x.hitIn; a.fi += x.falseIn; a.n++; if (x.acc < 95 && x.hit + x.falseIn >= 3) a.bad++; });
  console.log('fights', nF, 'skills', rows.length, 'errs', errs.slice(0, 3));
  Object.entries(Z).sort().forEach(([z, a]) => console.log(z, '일치율', (a.hit + a.fi ? Math.round(a.ok / (a.hit + a.fi) * 1000) / 10 : 100) + '%', '기술', a.n, '고칠 것', a.bad));
  await b.close();
})();
