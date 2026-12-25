// 보즈야 강의(field-bzdeck.js)의 좌표 · 숫자 · 이름 · 그림이 사이트 자료와 같은지 대조 — node tools/bozja-deck/check.js
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'); const J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
global.window = {}; global.document = {}; global.matchMedia = () => ({}); require(path.join(R, 'field-bzdeck.js'));
const F = window.JamBzDeck.facts, S = window.JamBzDeck.slides(), D = J('data/field/bozja.json'), RL = J('data/quest/relic.json').series.find(s => s.key === 'bozja'); let bad = 0; const no = (...a) => { bad++; console.log('✗', ...a); };
// 좌표: 구역 자료(점 · 마물 · 교전)와 퀘스트 · 유물 무기 자료 안에 같은 값이 있어야 함 (전초지 사람은 0.1 까지 봄)
const pts = (o, A = []) => { if (Array.isArray(o)) for (let i = 0; i + 1 < o.length; i++) if (typeof o[i] === 'number' && typeof o[i + 1] === 'number') A.push([o[i], o[i + 1]]); if (o && typeof o === 'object') { if (typeof o.x === 'number' && typeof o.y === 'number') A.push([o.x, o.y]); Object.values(o).forEach(v => pts(v, A)); } return A; };
const Z = Object.fromEntries(D.zones.map(z => [z.key, pts(z)])), Q = pts(D.quests).concat(pts(RL)), PG = fs.readFileSync(path.join(R, 'field-bz.js'), 'utf8'); let n = 0;
for (const [k, [z, x, y]] of Object.entries(F.P)) { n++; if (![...(Z[z] || []), ...Q].some(p => Math.abs(p[0] - x) < .06 && Math.abs(p[1] - y) < .06) && !PG.includes(`xy(${x}, ${y})`)) no('좌표가 자료에 없음', k, z, x, y); }
F.zones.forEach(([k, ko, rk], i) => { const z = D.zones[i]; if (!z || z.key !== k || z.name !== ko || z.rk !== rk) no('구역', k, ko, rk); });
if (F.rank.length !== 25) no('랭크 수', F.rank.length); F.rank.forEach((v, i) => { if (D.ranks[i][0] !== i + 1 || D.ranks[i][1] !== v) no('랭크 전과', i + 1, v, D.ranks[i]); });
Object.entries(F.open).forEach(([r, t]) => { if (!D.ranks[r - 1][2].some(x => x.includes(t))) no('랭크에 열리는 것', r, t); });
const act = (t, ic, w) => { const a = D.acts.find(a => a.n === t); if (!a || a.ic !== +ic) no('기술 · 그림', w, t, ic, a && a.ic); return a; };
F.slot.forEach(([t, ic]) => act(t, ic, '칸')); F.rec.forEach(([r, l], i) => l.forEach(([t, ic]) => { const a = act(t, ic, r); if (a && !D.rec[i][1].includes(a.i)) no('추천', r, t); }));
F.raids.forEach(([t, w, m], i) => { const r = D.raids[i]; if (r.n !== t.replace(/ ?<br>/g, ' ')) no('큰 전투 이름', t); if (m !== `최대 ${r.max}명`) no('인원', t, m); const k = /랭크 (\d+)/.exec(w), rk = /랭크 (\d+)/.exec(r.l.join()); if (k && +k[1] !== (r.rk || (rk ? +rk[1] : 0))) no('랭크', t, w, r.rk); });
F.stage.forEach(([t, il], i) => { const s = RL.stages[i]; if (!s || s.ko !== t || s.il !== il) no('무기 단계', t, il, s && s.ko, s && s.il); });
const X = [{ p: false, W: 1920, H: 1080, k: 1, ex: 0, ey: 0, w: 1920, h: 1080 }, { p: true, W: 1080, H: 1900, k: .36, ex: 0, ey: 0, w: 390, h: 686 }], im = new Set(['./assets/lec/eudeck/grain.webp']);
const txt = S.map(s => X.map(x => s.f(x)).join('')).join(''), pl = txt.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' '); (txt.match(/\.\/assets\/[^"')]+/g) || []).forEach(u => im.add(u)); im.forEach(u => { if (!fs.existsSync(path.join(R, u))) no('그림 없음', u); });
const used = new Set([...im].map(u => path.basename(u))); fs.readdirSync(path.join(R, 'assets/lec/bzdeck')).forEach(f => { if (!used.has(f)) no('안 쓰는 그림', f); });
// 재료 개수 · 훈장 · 퀘스트 이름
const mat = (t, k) => { const s = RL.stages.find(s => s.mats.some(m => m.ko === t)), d = s && s.mats.find(m => m.ko === t).src.some(x => (x.tip || '').includes(`한 번에 ${k}개`)); if (!d || !pl.includes(`${t} ${k}개`)) no('재료 개수', t, k); }; mat('씁쓸한 기억 덩어리', 5); mat('버려진 유물', 3); mat('빛나는 격정 덩어리', 3);
if (RL.stages[5].mats[0].n !== 15) no('마지막 재료'); D.medal.l.forEach(([t, , v]) => { if (!pl.includes(t) || !pl.includes(`+${v}%`)) no('훈장', t, v); });
const names = JSON.stringify([D, RL]).replace(/[‘’]/g, "'"); for (const m of new Set([...pl.matchAll(/「([^」]+)」/g)].map(m => m[1].replace(/[‘’]/g, "'")))) if (!m.split(' · ').every(t => names.includes(t))) no('「」 이름이 자료에 없음', m);
if (S.length !== 47) no('장 수', S.length);
console.log(`장 ${S.length} · 좌표 ${n}곳 · 그림 ${im.size}개 · 어긋남 ${bad}`); process.exit(bad ? 1 : 0);
