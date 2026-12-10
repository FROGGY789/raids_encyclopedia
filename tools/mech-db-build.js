/* 조사한 기술표(tools/mech-research/*.json) → mech-rules.js 안의 DB 블록
 * 각 파일: [{ zone, ko, en, ja, k, who, why, miss, conf, src[] }] — 한섭·일섭·글섭 위키 + 게임 데이터(Action.csv 한·영·일 같은 ID) 교차 확인
 * 사용: node tools/mech-db-build.js */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'mech-research'), out = {}, rank = { high: 3, mid: 2, low: 1 };
const ALIAS = { '보물고 우즈네어 운하': ['보물고 우즈네어 운하 심층', '보물고 우즈네어 운하 제전'] }; // 같은 몹이 나오는 다른 층
// 검수에서 고친 것 (던전 이름 공백 뺀 것|기술 이름)
// 화면에 나가는 문구에서 조사 메모(※…, 파일 이름·데이터 출처 이야기)를 뺌
const clean = t => String(t || '').replace(/\s*※[^。\n]*/g, '').replace(/[^.·—]*\b[\w-]+\.(js|json|csv)\b[^.·—]*/g, '').replace(/\s*\((?:Watery Grave|Doom|Bomb Boulder|Nameless Soul)\)/g, '').replace(/\s*\([A-Z][A-Za-z' -]+\)/g, '').replace(/[A-Z][A-Za-z]+\//g, '').replace(/\s*[—-]\s*위키[^.·]*/g, '').replace(/\s*\(로그[^)]*\)/g, '').replace(/\s{2,}/g, ' ').replace(/[\s·—,]+$/, '').trim();
const OVR = {
  '극라무토벌전|혼돈의 일격': { k: 'single', why: '라무가 두 명(가장 먼 사람과 무작위 한 명)에게 거는 혼돈 디버프 — 범위가 없어 대상 둘 다 피할 수 없고, 번개 폭풍 장판으로 풀어 줌' },
  '진라무토벌전|혼돈의 일격': { k: 'single' },
  '극왕모그루모그XII세토벌전|모그의 저주': { k: 'single', why: '뿌쿠라 뿌키가 무작위 2명에게 모글빙글 디버프(범위 없음) → 힐러가 에스나로 바로 풀어야 회전모그마에 안 죽음' }
};
const K = new Set(['raid', 'stack', 'spread', 'tb', 'tgt', 'single', 'avoid', 'auto', 'carrier']);
let n = 0, skip = 0;
fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().forEach(f => JSON.parse(fs.readFileSync(path.join(dir, f))).forEach(x => {
  if (!x.ko || !K.has(x.k)) { skip++; return; }
  [x.zone].concat(ALIAS[x.zone] || []).forEach(z => {
    const zk = String(z).replace(/\s+/g, ''), t = out[zk] || (out[zk] = {}), old = t[x.ko];
    if (old && !x.ovr && (rank[old[4]] || 0) >= (rank[x.conf] || 0)) return; // ovr: 실제 로그와 맞춰 다시 조사한 결과 → 예전 것보다 우선
    const o = OVR[zk + '|' + x.ko] || {}, k = o.k || x.k, why = clean(o.why || x.why);
    // 대상 수: 설명의 「두 명 · 3명」 등 (무작위 대상 기술에서 그 수까지 맞은 건 전부 대상자로 봄)
    const cm = /(\d|한|두|세|네|둘|셋|넷)\s*명/.exec(why), cnt = cm ? ({ 한: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4 }[cm[1]] || +cm[1] || 1) : 1;
    t[x.ko] = [k, k === 'tgt' || k === 'carrier' ? (o.who || x.who || '') : '', why, clean(o.miss || x.miss), o.conf || x.conf || 'mid', cnt].concat(x.manyhit && (o.k || x.k) === 'avoid' ? [1] : []); n++;
  });
}));
const body = '/* DB:BEGIN — tools/mech-db-build.js 로 만듦 (손으로 고치지 말 것) · [성격, 대상 규칙, 설명, 실수 기준, 확실도] */\nwindow.JAM_MECH_DB = ' + JSON.stringify(out) + ';\n/* DB:END */\n';
const p = path.join(__dirname, '..', 'mech-rules.js'); let s = fs.readFileSync(p, 'utf8');
s = /\/\* DB:BEGIN[\s\S]*?\/\* DB:END \*\/\n/.test(s) ? s.replace(/\/\* DB:BEGIN[\s\S]*?\/\* DB:END \*\/\n/, body) : s.replace(/\(function \(\) \{\n  if \(window\.JAM_MECH\) return;/, m => body + m);
fs.writeFileSync(p, s);
console.log('zones', Object.keys(out).length, 'entries', n, 'skipped', skip);
