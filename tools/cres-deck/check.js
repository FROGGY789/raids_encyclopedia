// 초승달 강의(field-crdeck.js)의 좌표 · 숫자 · 이름 · 그림이 사이트 자료와 같은지 대조 — node tools/cres-deck/check.js
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'); const J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
global.window = {}; global.document = {}; global.matchMedia = () => ({}); require(path.join(R, 'field-crdeck.js'));
const F = window.JamCrDeck.facts, S = window.JamCrDeck.slides(), D = J('data/field/cres.json'), RL = J('data/quest/relic.json').series.find(s => s.key === 'phantom'); let bad = 0; const no = (...a) => { bad++; console.log('✗', ...a); };
const X = [{ p: false, W: 1920, H: 1080, k: 1, ex: 0, ey: 0, w: 1920, h: 1080 }, { p: true, W: 1080, H: 1900, k: .36, ex: 0, ey: 0, w: 390, h: 686 }];
const txt = S.map(s => X.map(x => s.f(x)).join('')).join(''), pl = txt.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' ');
// 좌표: 섬은 구역 자료, 마을은 퀘스트 · 포크 타워 · 팬텀 웨폰 자료에 같은 값이 있어야 함
const pts = (o, A = []) => { if (Array.isArray(o)) for (let i = 0; i + 1 < o.length; i++) if (typeof o[i] === 'number' && typeof o[i + 1] === 'number') A.push([o[i], o[i + 1]]); if (o && typeof o === 'object') { if (typeof o.x === 'number' && typeof o.y === 'number') A.push([o.x, o.y]); Object.values(o).forEach(v => pts(v, A)); } return A; };
const Z = Object.fromEntries(D.zones.map(z => [z.key, pts(z)])), Q = pts(D.quests).concat(pts(RL)), say = JSON.stringify(D.raids); let n = 0;
for (const [k, [z, x, y]] of Object.entries(F.P)) { n++; if (![...(Z[z] || []), ...Q].some(p => Math.abs(p[0] - x) < .06 && Math.abs(p[1] - y) < .06) && !say.includes(`(${x.toFixed(1)}, ${y.toFixed(1)})`)) no('좌표가 자료에 없음', k, z, x, y); }
F.zones.forEach(([k, ko, lv], i) => { const z = D.zones[i]; if (z.key !== k || z.name !== ko || z.lv !== lv) no('구역', k, ko, lv); });
if (JSON.stringify(F.exp) !== JSON.stringify(D.exp)) no('경험치', F.exp, D.exp);
// 서포트 잡: 이름 · 기술 · 배우는 레벨 · 아이콘
F.job.forEach((t, i) => { const j = D.jobs.find(q => q.i === i); if (!j || j.n !== t || j.ic !== 82271 + i) no('서포트 잡', i, t); }); if (D.jobs.length !== F.job.length) no('잡 수');
F.buff.forEach(([t, ic, job, lv]) => { const j = D.jobs.find(q => q.n === job), a = j && j.a.find(q => q[1] === t); if (!a || a[0] !== lv || a[2] !== +ic) no('크리스탈 기술', t, ic, job, lv, a); });
{ const a = D.jobs[0].a.find(q => q[1] === '탐구심'); if (!a || a[0] !== 15 || a[2] !== 64591) no('탐구심', a); }
const src = c => D.jobs.filter(j => j.s[0] === 'b' && c.includes(j.s[1])).length, ce = D.jobs.filter(j => /^c\d/.test(j.s[0])).length; [[src([45043]), 5], [src([45044]), 4], [src([51975, 51976]), 6], [ce, 5]].forEach(([a, b], i) => { if (a !== b) no('얻는 길', i, a, b); });
F.raids.forEach(([t, w, m], i) => { const r = D.raids[i]; if (r.n !== t || m !== r.p || w !== `지식 레벨 ${r.lv}부터`) no('포크 타워', t, w, m); });
F.gear.forEach(([t, il, c, p], i) => { const g = D.gear['sn'[i]]; if (g.n !== t || g.il !== il || g.cur.n !== c || g.p !== p) no('장비', t); if (!pl.includes(`아이템 레벨 ${il}`)) no('장비 글', t); });
[['s', 0], ['s', 1], ['n', 0], ['n', 1], ['n', 2]].forEach(([k, i]) => Object.entries(D.gear[k].st[i][1]).forEach(([id, [c]]) => { if (!pl.includes(D.gear.m[id].n) || !pl.includes(c + '개')) no('강화 재료', D.gear.m[id].n, c); }));
F.stage.forEach(([t, il], i) => { const s = RL.stages[i]; if (!s || s.ko !== t || s.il !== il) no('무기 단계', t, il); });
if (D.cipher[1] !== 200 || D.cipher[2] !== 320 || !pl.includes('은화 200개 · 금화 320개')) no('기동증', D.cipher.slice(1));
// 레벨 구간: 그 땅에서 가까운 마물이 정말 그 레벨인지
F.band.forEach(([a, b, z, t]) => { const zn = D.zones[z], ar = zn.areas.find(q => q[0] === t); if (!ar) return no('땅 이름', t); const m = zn.mobs.filter(q => q.x && q.l[0] >= a && q.l[0] <= b && Math.hypot(q.x - ar[1], q.y - ar[2]) < 12); if (m.length < 2) no('레벨 구간', t, a, b, m.length); });
// 보스 장의 기술 이름은 포크 타워 자료에 있어야 함
S.filter(s => /^[힘마]의 탑 [①-④]/.test(s.t)).forEach(s => { const r = D.raids['힘마'.indexOf(s.t[0])], b = r.b['①②③④'.indexOf(s.t[5])]; if (!b || !s.t.endsWith(b.n)) return no('보스', s.t); const h = s.f(X[0]); for (const m of h.matchAll(/<div><b>([^<]+)<\/b><span>/g)) m[1].split(' · ').forEach(q => { if (!b.m.some(k => k[0].includes(q))) no('기술 이름', b.n, q); }); });
const im = new Set(['./assets/lec/eudeck/grain.webp']); (txt.match(/\.\/assets\/[^"')]+/g) || []).forEach(u => im.add(u)); F.buff.forEach(q => im.add(`./assets/lec/crdeck/${q[1]}.webp`)); im.forEach(u => { if (!fs.existsSync(path.join(R, u))) no('그림 없음', u); });
const used = new Set([...im].map(u => path.basename(u))); fs.readdirSync(path.join(R, 'assets/lec/crdeck')).forEach(f => { if (!used.has(f)) no('안 쓰는 그림', f); });
const names = JSON.stringify([D, RL]).replace(/[‘’]/g, "'"); for (const m of new Set([...pl.matchAll(/「([^」]+)」/g)].map(m => m[1]))) if (!names.includes(m)) no('「」 이름이 자료에 없음', m);
Object.entries(window.JamCrDeck.at).forEach(([k, v]) => { if (!(v > 1 && v < S.length)) no('여는 장 번호', k, v); });
console.log(`장 ${S.length} · 좌표 ${n}곳 · 그림 ${im.size}개 · 어긋남 ${bad} · 여는 장 ${JSON.stringify(window.JamCrDeck.at)}`); process.exit(bad ? 1 : 0);
