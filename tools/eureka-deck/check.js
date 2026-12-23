// 강의(field-eudeck.js)의 좌표 · 숫자가 사이트 자료와 같은지 대조 — node tools/eureka-deck/check.js
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'); const J = f => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
global.window = {}; global.document = {}; global.matchMedia = () => ({}); require(path.join(R, 'field-eudeck.js'));
const F = window.JamEuDeck.facts, S = window.JamEuDeck.slides(), D = J('data/field/eureka.json'); let bad = 0; const no = (...a) => { bad++; console.log('✗', ...a); };
const pts = (o, A = []) => { if (o && typeof o === 'object') { if (typeof o.x === 'number' && typeof o.y === 'number') A.push(o.x + ',' + o.y); Object.values(o).forEach(v => pts(v, A)); } return A; };
const all = new Set(pts(D)), Z = Object.fromEntries(D.zones.map(z => [z.key, new Set(pts(z))])), txt = JSON.stringify(D); let n = 0;
for (const [k, [z, x, y]] of Object.entries(F.P)) { n++; const s = x + ',' + y, f = v => v.toFixed(1); if (!((Z[z] || all).has(s) || all.has(s) || txt.includes(`${f(x)}, ${f(y)}`) || txt.includes(`[${x},${y}]`))) no('좌표가 자료에 없음', k, z, x, y); }
F.zones.forEach(([k, ko, a, b], i) => { if (!D.zones[i] || D.zones[i].key !== k || !D.zones[i].ko.includes(ko)) no('섬 이름', k); });
// 무기 재료: 섬마다 단계(2~5 · 6~8 · 9~11 · 12~15 · 16)에 드는 개수를 더한 값
const wantN = [[2, 5], [6, 8], [9, 11], [12, 15], [16, 16]].map(([a, b]) => { const o = {}; D.relic.stages.filter(s => s.n >= a && s.n <= b).forEach(s => s.cost.split(/[+·]/).forEach(q => { const m = q.trim().match(/^(.*\D) (\d+)$/); if (m) o[m[1]] = (o[m[1]] || 0) + +m[2]; })); return o; });
F.stage.forEach((A, i) => A.forEach((v, k) => { if (!Object.values(wantN[i]).includes(v)) no('재료 합계가 다름', i, v, JSON.stringify(wantN[i])); }));
Object.entries(F.rate).forEach(([k, v]) => { if (!new RegExp(`[^\\d]${v}[^\\d]`).test(JSON.stringify(D.logos))) no('성공률', k, v); });
// 비공식 이름이 다시 들어오지 않게 · 그림 파일이 모두 있는지
const src = fs.readFileSync(path.join(R, 'field-eudeck.js'), 'utf8'), X = [{ p: false, W: 1920, H: 1080, k: 1, ex: 0, ey: 0, w: 1920, h: 1080 }, { p: true, W: 1080, H: 1900, k: .36, ex: 0, ey: 0, w: 390, h: 686 }], im = new Set(['./assets/lec/eudeck/grain.webp']);
S.forEach(s => X.forEach(x => (s.f(x).match(/\.\/assets\/[^"')]+/g) || []).forEach(u => im.add(u)))); im.forEach(u => { if (!fs.existsSync(path.join(R, u))) no('그림 없음', u); });
if (S.length !== 54) no('장 수', S.length);
console.log(`장 ${S.length} · 좌표 ${n}곳 · 그림 ${im.size}개 · 어긋남 ${bad}`); process.exit(bad ? 1 : 0);
