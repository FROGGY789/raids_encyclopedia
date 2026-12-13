// 공략 자동 검사기 — 새 레이드(또는 고친 레이드)를 배포하기 전에 돌림
// 사용: node tools/guide-lint.js <열쇠|all> [--json]
//   예) node tools/guide-lint.js alp3        → 그 열쇠 하나
//       node tools/guide-lint.js all         → 모든 공략
// 결과: ✖ 오류(꼭 고칠 것) · ⚠ 경고(보고 판단) · 마지막 줄에 개수 요약. 오류가 있으면 종료 코드 1.
// 규칙서: docs/NEW-RAID.md · GUIDE-RULES.md
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const WANT = process.argv[2] || 'all', JSONOUT = process.argv.includes('--json');

// ── notes-*.js 를 브라우저 없이 읽기 (audit-order.js 와 같은 방식) ──
const files = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/notes-[a-z0-9-]+\.js/g).filter((v, i, a) => a.indexOf(v) === i);
const store = {}; const ls = { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] };
const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } });
const win = { localStorage: ls, sessionStorage: ls, location: { search: '', hash: '' }, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, createElement: el, head: el(), body: el(), documentElement: el() }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
win.window = win; win.console = { log() {}, warn() {}, error() {} }; win.setTimeout = () => 0; win.requestAnimationFrame = () => 0;
const ctx = vm.createContext(win);
const raw = [], src = {};
for (const f of files) {
  let code = ''; try { code = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { continue; }
  try { vm.runInContext(code, ctx, { filename: f }); } catch (e) { console.error('읽기 실패', f, e.message); }
  if (win.JamHW && !win.JamHW.__w) { const o = win.JamHW.add.bind(win.JamHW); win.JamHW.add = d => { raw.push(d); return o(d); }; win.JamHW.__w = 1; }
  const keys = code.match(/key:\s*'([a-z0-9]+)'/g) || []; keys.forEach(k => { const kk = k.match(/'(.+)'/)[1]; (src[kk] = src[kk] || []).push(f); });
}

// ── 규칙 ──
const ROLES = new Set(['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4', 'MT', 'ST']);
const BANNED_SRC = /(인벤|나무위키|game8|레딧|reddit|유튜브|youtube|콘솔게임즈|consolegames|위키에서|\((?:위키|인벤|영상)\))/i;
const SLANG = /(허벌|빅엿|날먹|호구|존나|졸라|ㅈㄴ|씹|개꿀|꿀잼|노잼|ㅋㅋ|ㅎㅎ|ㅠㅠ)/;
const tx = h => String(h == null ? '' : h).replace(/<[^>]+>/g, '');
const base = n => String(n).replace(/#\d+$/, '').trim();

const out = []; let nCard = 0; const seenSet = new Set();
const add = (lv, id, msg) => out.push({ lv, id, msg });

raw.forEach(def => {
  if (!def || !def.key || (WANT !== 'all' && def.key !== WANT)) return;
  if (seenSet.has(def.key)) return; seenSet.add(def.key);
  const PH = def.PH || [];
  if (!PH.length) { add('E', def.key, '페이즈가 하나도 없음'); return; }
  // 세트 단위
  const first = PH[0] && PH[0].cards && PH[0].cards[0];
  if (first && PH.length > 1 && !/준비|추천 징|징/.test(tx(first.h))) add('S', def.key + '/' + PH[0].id + ':0', `첫 카드가 「준비 · 추천 징」이 아님 (「${tx(first.h)}」)`);
  if (!def.SRC || !Object.keys(def.SRC || {}).length) add('W', def.key, '출처 목록(SRC)이 비어 있음');

  PH.forEach(ph => (ph.cards || []).forEach((c, ci) => {
    nCard++;
    const id = def.key + '/' + ph.id + ':' + ci, H = tx(c.h);
    const steps = (c.steps || []).map(tx), d = Array.isArray(c.d) ? c.d : [];
    const S = d.find(o => o && o.seq), seq = (S && S.seq) || c.seq || [];
    const start = (S && S.start) || c.start || {};
    // 1) 글
    if (!H.trim()) add('E', id, '카드 제목(h)이 비어 있음');
    const allText = [H, tx(c.cap), ...steps].join(' ');
    if (BANNED_SRC.test(allText)) add('E', id, `글 안에 출처·사이트 이름: 「${allText.match(BANNED_SRC)[0]}」 → 출처는 SRC 에만`);
    if (SLANG.test(allText)) add('E', id, `속어·이모티콘: 「${allText.match(SLANG)[0]}」 → 고상한 말로`);
    steps.forEach((l, i) => {
      if (!/^\s*\[[^\]]+\]/.test(l)) add('S', id, `${i + 1}번 줄 맨 앞에 [키워드] 칩이 없음: ${l.slice(0, 60)}`);
      if (!/[:：]/.test(l)) add('S', id, `${i + 1}번 줄이 「머리: 설명」 꼴이 아님: ${l.slice(0, 60)}`);
      if (l.length > 140) add('W', id, `${i + 1}번 줄이 너무 김(${l.length}자) → 나누기`);
    });
    if (!steps.length) return;
    // 2) 3D 가 있는지
    if (!S && !c.seq) { add('E', id, '3D 장면(seq)이 없음 → 줄마다 장면 하나'); return; }
    if (!seq.length) { add('E', id, 'seq 가 비어 있음'); return; }
    // 3) seqMap
    const sm = c.seqMap;
    if (sm) {
      if (sm.length !== steps.length) add('E', id, `seqMap 길이 ${sm.length} ≠ 줄 수 ${steps.length}`);
      sm.forEach((v, i) => { if (!(v >= 1 && v <= seq.length)) add('E', id, `seqMap[${i}] = ${v} → 1~${seq.length} 밖`); if (i && v < sm[i - 1]) add('W', id, `seqMap 이 거꾸로 감 (${sm[i - 1]} → ${v})`); });
    } else if (seq.length !== steps.length) add('W', id, `줄 ${steps.length}개 · 장면 ${seq.length}개인데 seqMap 이 없음 → 줄과 장면이 어긋날 수 있음`);
    // 4) 물건 · 장판 시점
    const units = new Map();
    d.forEach(o => { if (o && typeof o.b === 'string') { const b = base(o.b); (units.get(b) || units.set(b, []).get(b)).push(o); } });
    d.forEach(o => {
      if (!o || o.seq) return;
      const nm = o.b ? `「${o.b}」` : o.z ? `장판(${o.z})` : o.t ? `글자「${o.t}」` : o.plat ? `발판` : '물건';
      if (o.sq != null && o.sq !== false && (o.sq < 0 || o.sq > seq.length)) add('E', id, `${nm} sq ${o.sq} → 장면 수(${seq.length}) 밖`);
      if (o.sq != null && o.gq != null && o.gq !== false && +o.gq < +o.sq) add('E', id, `${nm} gq ${o.gq} < sq ${o.sq} → 나오기도 전에 사라짐`);
      if (o.step != null && o.sq == null) add('W', id, `${nm} 옛 step 사용 → sq 로 바꾸기`);
      if (typeof o.b === 'string' && /^\s*\d+\s*$/.test(base(o.b))) add('E', id, `이름이 숫자뿐: '${o.b}' → 진짜 이름 + 번호`);
      if (o.z === 'c' && o.r != null && o.r < 4 && o.k !== 'safe') add('W', id, `${nm} 반지름 ${o.r} → 너무 작아 안 보일 수 있음`);
    });
    // 5) seq 항목 안의 이름
    const okUnit = n => n === '*' || units.has(base(n)) || ROLES.has(n);
    seq.forEach((s, j) => {
      if (!s) return; const n = j + 1;
      if (s.by && !okUnit(s.by)) add('W', id, `${n}번 장면 by「${s.by}」 가 카드에 없는 이름`);
      ['bm', 'dash'].forEach(k => { if (s[k] && typeof s[k] === 'object') Object.keys(s[k]).forEach(u => { if (!okUnit(u)) add('W', id, `${n}번 장면 ${k}「${u}」 가 카드에 없는 이름`); }); });
      if (s.mv && typeof s.mv === 'object') Object.keys(s.mv).forEach(r => { if (!ROLES.has(r) && r !== '*' && !units.has(base(r))) add('E', id, `${n}번 장면 mv 에 모르는 역할 「${r}」`); });
      if (Array.isArray(s.mk)) s.mk.forEach(r => { if (!ROLES.has(r) && !units.has(base(r))) add('W', id, `${n}번 장면 mk 에 모르는 역할 「${r}」`); });
      const vis = s.cast || s.mv || s.bm || s.dash || s.mk || s.tg || s.beam || s.tint || s.face || s.pface || s.form || s.up
        || d.some(o => o && !o.seq && (+o.sq === n || +o.gq === n - 1));
      if (!vis && n > 1) add('W', id, `${n}번 장면에 눈에 보이는 변화가 없음 → 강조(★)로 보이는지 확인`);
    });
    // 6) 시작 자리
    if (!Object.keys(start).length) add('W', id, '파티 시작 자리(start)가 없음');
    else Object.keys(start).forEach(r => { if (!ROLES.has(r)) add('W', id, `start 에 모르는 역할 「${r}」`); });
    // 7) 글에 나오는 몹·물건이 그림에 있는지 (칩 이름 기준)
    steps.forEach((l, i) => { const m = l.match(/^\s*\[([^\]]+)\]/); if (!m) return;
      m[1].split(/\s*·\s*/).forEach(k => { if (/사하긴|골렘|쫄|분신|혜성|폭탄|말뚝|구슬|탑|기둥|감옥|회오리/.test(k) && !seq.some(s => s && s.cast && String(s.cast).includes(k)) && !units.has(k) && ![...units.keys()].some(u => u.includes(k) || k.includes(u))) add('W', id, `${i + 1}번 줄 칩 「${k}」 가 그림에 없음`); }); });
  }));
});

// 순서 점검기(audit-order) 결과도 같은 열쇠만 붙임
try {
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'audit-order.js'), ROOT], { encoding: 'utf8', maxBuffer: 64e6 });
  (r.stdout || '').split('\n').forEach(l => { const m = l.match(/^([a-z0-9]+)\/(\S+)\s+(.*)$/); if (m && (WANT === 'all' || m[1] === WANT)) add('W', m[1] + '/' + m[2], '[순서] ' + m[3]); });
} catch (e) { /* 없으면 넘어감 */ }

if (WANT !== 'all' && !seenSet.size) { console.log(`열쇠 「${WANT}」 공략을 못 찾음 (index.html 에 notes 파일이 들어 있는지 확인)`); process.exit(2); }
const E = out.filter(x => x.lv === 'E'), W = out.filter(x => x.lv === 'W'), ST = out.filter(x => x.lv === 'S');
// 글 꼴(S)은 열쇠 하나를 볼 때만 줄마다 보여 줌 · all 에서는 공략별 개수만
if (WANT === 'all' && !JSONOUT) { const n = {}; ST.forEach(x => { const k = x.id.split('/')[0]; n[k] = (n[k] || 0) + 1; }); out.splice(0, out.length, ...out.filter(x => x.lv !== 'S')); Object.entries(n).sort((a, b) => b[1] - a[1]).forEach(([k, c]) => out.push({ lv: 'S', id: k, msg: `글 꼴(칩 · 「머리: 설명」 · 준비 카드) ${c}곳 → node tools/guide-lint.js ${k}` })); }
if (JSONOUT) console.log(JSON.stringify({ sets: [...seenSet], cards: nCard, errors: E, warnings: W, style: ST, files: WANT !== 'all' ? src[WANT] || [] : undefined }, null, 1));
else {
  out.sort((a, b) => ('ESW'.indexOf(a.lv) - 'ESW'.indexOf(b.lv)) || a.id.localeCompare(b.id));
  out.forEach(x => console.log(`${x.lv === 'E' ? '✖' : x.lv === 'S' ? '·' : '⚠'} ${x.id}  ${x.msg}`));
  console.log(`\n공략 ${seenSet.size}개 · 카드 ${nCard}장 · 오류 ${E.length} · 경고 ${W.length} · 글 꼴 ${ST.length}`);
}
process.exit(E.length ? 1 : 0);
