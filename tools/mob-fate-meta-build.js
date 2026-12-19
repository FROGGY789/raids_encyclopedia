#!/usr/bin/env node
/* tools/mob-fate-meta-build.js — 마물사전 「돌발」 탭의 돌발별 덧붙임 정보(data/mob/fate-meta.json) 만들기
 *
 *   node tools/mob-fate-meta-build.js
 *
 * 읽는 것(저장소 안): data/mob/fate/<지역>.json(돌발 이름·지역) · data/ach.json(업적 이름·설명) · data/quest/relic.json(고대무기 단계·재료 이름)
 * 쓰는 것: data/mob/fate-meta.json
 *   { v:1, f:{ "<돌발 번호>": { t:[태그], s:1(별), c:"소환 조건", ch:[연결 순서], a:업적 번호, r:"고대무기 글", n:"짧은 설명·보상", u:1(자료 하나뿐) } },
 *     nm:{ 목록에 없는 연결 단계 번호: 이름 }, an:{ 업적 번호: 업적 이름 } }
 *   ch: 돌발 번호를 나오는 순서대로. 한 칸이 [번호, 번호] 묶음이면 같은 단계의 다른 위치이거나 둘 중 하나(갈림)라는 뜻.
 *       돌발 탭 목록에 없는 번호(게임 데이터에는 있지만 위치를 못 찾아 목록에서 빠진 돌발)도 순서를 이어 주려고 넣는다.
 *   태그: 특돌 · 업적 · 연결 · 고대무기 · 보상 · 이벤트 · 퀘스트
 *
 * 근거(이 파일에 손으로 옮겨 둔 것):
 *   - 특돌·연결·소환 조건: 여러 공략 자료를 맞춰 봄. 자료가 하나뿐이면 u:1.
 *       게임 데이터 Fate 시트의 보스 표시(전용 음악·특수 보스 칸)도 특돌 판단에 같이 씀.
 *   - 업적: data/ach.json 의 「돌발 임무 '이름'을 최고 평가로 완료」 업적 → 돌발 이름을 번호로 맞춤(이름이 안 맞으면 ACH_FIX).
 *   - 고대무기 · 아트마/발광성 크리스탈/기억 덩어리/데미아트마: 지역마다 정해짐 → data/quest/relic.json 의 「지역 돌발」 재료와
 *       아래 ZONE_CHECK(공략 자료 돌발별 기록·보상 기록에서 지역마다 모은 재료 번호)가 같은지 확인한 뒤 그 지역 돌발 전부에 붙임.
 *   - 고대무기 · 아니무스(황도 12문서) 돌발: 게임 데이터 RelicNote 시트 Fate[0..2] 를 BOOKS 에 옮김.
 *   - 이벤트 돌발: 게임 데이터 Fate 시트의 시작 화면 그림(이벤트 전용) + 공략 자료의 이벤트 표시.
 *   - 아이템·날씨·NPC·퀘스트 이름은 한국어 게임 데이터(번호를 옆에 적음). 자료 출처 이름은 데이터에 쓰지 않는다.
 */
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const J = p => JSON.parse(fs.readFileSync(path.join(R, p), 'utf8'));

// ── 돌발 목록(이름·지역)
const FATE = {}; // id → { ko, z }
for (const f of fs.readdirSync(path.join(R, 'data/mob/fate'))) {
  if (!/^\d+\.json$/.test(f)) continue;
  const z = +f.slice(0, -5);
  for (const r of J('data/mob/fate/' + f).f) FATE[r[0]] = { ko: r[1], z };
}
// 돌발 탭 목록에 없는 돌발의 한국어 이름(한국어 Fate.csv 그대로, 이름 넣기 칸은 풀어서)
const KO_EXTRA = {
  162: '붉은둔덕 요새 전투: 요격전', 644: '구세신께 바치는 제물: 함정편', 645: '구세신께 바치는 제물: 응징편', 646: '구세신께 바치는 제물: 요마편',
  1320: '다타크족의 여행: 대왕 출진', 1870: '토크로네: 사냥의 비책', 1921: '마술다람쥐 마이카: 진행',
};
// 이름 넣기 칸(BNpcName 10400 「키」 · 11143 「N-6205」)이 빠진 채 목록에 들어간 이름 → 글에서는 바른 이름을 씀
const KO_FIX = { 1843: '키의 기억: 통신기 확장', 1844: '키의 기억: N-6205 방어', 1855: '키의 기억: 침략 병기 파괴' };
const nm = id => KO_FIX[id] || (FATE[id] && FATE[id].ko) || KO_EXTRA[id] || null;
const q = id => { const n = nm(id); if (!n) throw new Error('이름 없는 돌발 ' + id); return '「' + n + '」'; };
// 조사: 이름 끝 한글 받침으로 고름
const bat = id => { const h = (nm(id) || '').match(/[가-힣](?=[^가-힣]*$)/); return h ? (h[0].charCodeAt(0) - 0xAC00) % 28 > 0 : false; };
const qo = id => q(id) + (bat(id) ? '을' : '를'), qs = id => q(id) + (bat(id) ? '이' : '가'), qw = id => q(id) + (bat(id) ? '과' : '와');

const OUT = {};
const ent = id => (OUT[id] || (OUT[id] = { t: [] }));
const tag = (id, t) => { const e = ent(id); if (!e.t.includes(t)) e.t.push(t); return e; };
const addN = (id, s) => { const e = ent(id); e.n = e.n ? e.n + ' · ' + s : s; };
const setC = (id, s) => { const e = ent(id); if (e.c && e.c !== s) e.c = e.c + ' ' + s; else e.c = s; };
const flat = ch => ch.flatMap(x => (Array.isArray(x) ? x : [x]));

// ── 연결 돌발 · 소환 조건
// steps: 순서([번호] 묶음 가능) · c: { 번호: 조건 글 } (없으면 「앞 단계 다음에 이어서 나타납니다」) · u: 자료 하나뿐
const CHAINS = [
  // 신생
  { steps: [158, 168, 164], u: 1 },
  { steps: [159, 160, 161, 162], u: 1, c: { 160: `${qo(159)} 성공하면 이어서 나타납니다.`, 161: `${q(160)} 다음에 나타나며, 이후 ${qw(161)} ${qs(162)} 실패할 때까지 번갈아 나타납니다. 하나라도 실패하면 ${q(159)}부터 다시 시작합니다.` } },
  { steps: [191, 192, 193, 194], u: 1, c: { 195: '' } },
  { steps: [264, 265], u: 1 }, { steps: [456, 419], u: 1 },
  { steps: [451, 452, 453], u: 1, c: { 451: '제재소 세 돌발은 순서가 있지만 서로를 조건으로 하지 않고, 보통 10~15분 간격으로 돌아가며 나타납니다.', 452: '제재소 세 돌발은 순서가 있지만 서로를 조건으로 하지 않고, 보통 10~15분 간격으로 돌아가며 나타납니다.', 453: '제재소 세 돌발은 순서가 있지만 서로를 조건으로 하지 않고, 보통 10~15분 간격으로 돌아가며 나타납니다.' } },
  { steps: [501, 502, [503, 504]], u: 1, c: { 501: '「포르탕 가 공병」(BNpcName 1862)에게 말을 걸어 시작합니다.', 503: `${qo(502)} 성공하면 나타납니다.`, 504: `${qs(502)} 실패하면 나타납니다.` } },
  { steps: [568, 569], u: 1, c: { 569: `${qo(568)} 성공해야 나타납니다.` } },
  { steps: [570, 571], u: 1, c: { 571: `${qo(570)} 성공해야 나타납니다.` } },
  { steps: [610, 611], u: 1 },
  { steps: [643, 644, 645, 646], u: 1 },
  // 창천
  { steps: [736, 737], u: 1 }, { steps: [740, 741], u: 1 },
  { steps: [766, 767, 756, 757, 758], u: 1, c: { 756: `${q(767)} 다음에 「인정 많은 슬릭트릭스」(BNpcName 4416)에게 말을 걸어 시작합니다.` } },
  { steps: [791, 792], u: 1 }, { steps: [809, 810], u: 1 }, { steps: [811, 812], u: 1 }, { steps: [815, 816], u: 1 },
  { steps: [827, 828], u: 1 }, { steps: [840, 841], u: 1 }, { steps: [853, 854], u: 1 }, { steps: [861, 862, 863], u: 1 },
  { steps: [889, 890], u: 1 },
  { steps: [868, 869, 870, 871], extra: [872, 873, 874], u: 1, c: {
    868: `${q(872)}·${q(873)}·${q(874)} 세 돌발을 모두 끝내야 이어진다고 알려져 있으나, 어느 단계의 조건인지는 자료마다 다릅니다. 한 번 나오면 최소 1시간은 다시 나타나지 않습니다.`,
    871: `${q(870)} 다음에 이어지며, ${q(872)}·${q(873)}·${q(874)} 세 돌발(순서 무관)도 끝나 있어야 합니다.`,
    872: `끝내 두면 「검은미늘 토벌전」 연결(${q(868)} → ${q(871)})의 조건이 됩니다.`, 873: `끝내 두면 「검은미늘 토벌전」 연결(${q(868)} → ${q(871)})의 조건이 됩니다.`, 874: `끝내 두면 「검은미늘 토벌전」 연결(${q(868)} → ${q(871)})의 조건이 됩니다. 「하얀 어린용」(BNpcName 3948)이 시작을 부탁합니다.` } },
  // 홍련
  { steps: [1112, 1113, 1114], u: 1 }, { steps: [1135, 1139], u: 1 }, { steps: [1159, 1160, 1161], u: 1 }, { steps: [1167, 1168], u: 1 },
  { steps: [1173, 1174, 1175], u: 1 },
  { steps: [1205, 1194], u: 1, c: { 1205: '「아지랑이의 자나자크」(BNpcName 6452)에게 말을 걸어 시작합니다.' } },
  { steps: [1208, 1209, 1210], u: 1 }, { steps: [1211, 1212, 1213], u: 1 }, { steps: [1214, 1215], u: 1 }, { steps: [1216, 1217], u: 1 },
  { steps: [1250, 1251], u: 1 }, { steps: [1269, 1270], u: 1 }, { steps: [1303, 1304, 1305], u: 1 },
  { steps: [1306, 1307, 1308, 1309, 1310, 1311, 1312, 1313, 1315, 1316, 1318, 1319, 1320], u: 1, c: { 1309: `${qs(1308)} 끝나고 최대 20분쯤 뒤에 나타납니다.` } },
  // 칠흑
  { steps: [1441, 1442, 1443, 1444, 1445, [1446, 1447], [1448, 1449], 1450], u: 1, c: { 1443: `${q(1442)} 다음에 「활소리의 먀르나」(BNpcName 8483)에게 말을 걸어 시작합니다.`, 1444: `${qs(1443)} 끝나고 약 10분 뒤에 나타납니다.`, 1445: `${qs(1444)} 끝나고 약 10분 뒤에 나타납니다.` } },
  { steps: [1477, 1478, 1479], u: 1 },
  { steps: [1480, 1481, 1482, 1483, 1484, 1485, 1486, 1487], u: 1, c: { 1484: `${qs(1483)} 끝나고 약 15분 뒤에 나타납니다.` } },
  { steps: [1495, 1492, 1494], u: 1 },
  { steps: [1500, 1501, 1497, 1496, 1502, 1503, 1504], u: 1, c: {
    1500: '「레이크랜드 나무꾼」(BNpcName 8847)에게 말을 걸어 시작합니다.',
    1501: `${qo(1500)} 성공하면 나무꾼을 따라간 곳에서 나타납니다.`,
    1497: `${qw(1500)} 같은 때에 시작되는 다른 갈래입니다.`,
    1496: `${qs(1497)} 끝나고 얼마 뒤에 나타납니다.`,
    1502: `${q(1501)}·${q(1496)} 갈래를 끝낸 뒤 「행상인으로 보이는 남자」(BNpcName 8928)에게 말을 걸어 시작합니다. 같은 자리에 다른 돌발이 떠 있으면 나타나지 못해 연결이 처음부터 다시 시작될 수 있습니다.`,
    1503: `${q(1502)} 다음에 나타납니다. 이 돌발이 재출현 대기 중이면 나타나지 않습니다.`,
    1504: `${qo(1503)} 끝내면 같은 자리에서 바로 나타납니다.` } },
  { steps: [1509, 1510], u: 1 },
  { steps: [1511, 1512, 1513, 1514, 1515, 1516, 1517, 1518], u: 1, c: { 1512: `${q(1511)} 다음에 「다말」(BNpcName 8295)에게 말을 걸어 시작합니다.`, 1515: `${qs(1514)} 끝나고 약 15분 뒤에 나타납니다.`, 1517: `${q(1516)} 다음에 「다말」(BNpcName 8295)에게 말을 걸어 시작합니다.` } },
  // 효월
  { steps: [1783, 1784, 1791], u: 1 }, { steps: [1803, 1804, 1805], u: 1 },
  // 황금
  { steps: [1889, 1890], u: 1 }, { steps: [1891, 1892], u: 1 }, { steps: [1895, 1896], u: 1 }, { steps: [1903, 1904], u: 1 },
  { steps: [1917, 1918], u: 1 }, { steps: [1936, 1937], u: 1 }, { steps: [1940, 1941], u: 1 }, { steps: [1942, 1943], u: 1 }, { steps: [1950, 1951], u: 1 },
];
CHAINS[2].c = { 195: `${q(192)}·${q(193)}·${q(194)} 가운데 하나가 끝난 뒤 이어질 수 있는 마무리 돌발입니다.` };
CHAINS[2].extra = [195];

// ── 특수 돌발(특돌): 보스 돌발 · 조건 · 연결 · 보상
const BOSS = [
  { ids: [196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207], boss: '오딘', u: 1,
    c: '검은장막 숲 네 지역 가운데 한 곳에 날씨 「투기」(Weather 20)가 찾아오면 나타납니다. 나타나 있는 동안 검은장막 숲 전체가 「투기」 날씨가 되며, 아이콘은 미니맵에만 보입니다.',
    n: '보상 「오딘의 겉옷」(Item 6164, 교환용)' },
  { ids: [505], boss: '베히모스', u: 1, ch: [505, 506],
    c: '앞선 돌발 없이 무작위로 나타납니다. 점검 뒤 정해진 시간 안에 나타나며, 「부상당한 마수」를 끝낸 뒤 한동안(약 36시간)은 다시 나타나지 않는 것으로 알려져 있습니다.',
    n: '두 단계 보스 돌발의 첫 단계입니다. 베히모스가 체력 절반쯤에서 달아나면 「부상당한 마수」로 이어집니다.' },
  { ids: [506], boss: '베히모스', u: 1, ch: [505, 506],
    c: `${q(505)}에서 베히모스가 체력 절반쯤에서 달아난 뒤 이어서 나타납니다.`,
    n: '보상 「베히모스의 뿔」(Item 6155, 교환용)' },
  { ids: [902], boss: '커얼레기나', u: 1, ch: [902, [903, 904], [905, 906, 907]],
    c: '날씨 「야수번개」(Weather 53)와 함께 나타나는 세 단계 연결 돌발의 첫 단계입니다.', n: '보상 「커얼레기나 뿔」(Item 12252, 교환용)', star: 0 },
  { ids: [903, 904], boss: '커얼레기나', u: 1, ch: [902, [903, 904], [905, 906, 907]],
    c: `${qs(902)} 끝나고 4~12시간 뒤, 날씨 「야수번개」(Weather 53)와 함께 나타납니다.`, n: '보상 「커얼레기나 뿔」(Item 12252, 교환용)', star: 0 },
  { ids: [905, 906, 907], boss: '커얼레기나', u: 1, ch: [902, [903, 904], [905, 906, 907]],
    c: `${q(902)} → ${qo(903)} 차례로 끝낸 뒤 4~12시간이 지나면 날씨 「야수번개」(Weather 53)와 함께 나타납니다. 아이콘은 미니맵에만 보입니다.`,
    n: '보상 「커얼레기나 뿔」(Item 12252, 교환용)' },
  { ids: [877, 878, 879], boss: '야광화', u: 1,
    c: '날씨 「번개파동」(Weather 54)이 몇 분 동안 찾아오면 나타나며, 날씨가 끝나도 돌발은 30분 동안 이어집니다. 한 번 나오면 약 34~48시간 뒤에야 다시 나타납니다.',
    n: '보상 「프로토 알테마 장갑판」(Item 12253, 교환용) · 이 특수 돌발에는 업적이 없습니다' },
  { ids: [1103, 1104, 1105], boss: '익시온', u: 1,
    c: '날씨 「전선뇌우」(Weather 87)와 함께 나타납니다. 아이콘은 미니맵에만 보입니다.', n: '보상 「익시온의 뿔조각」(Item 20638, 교환용)' },
  { ids: [1106, 1107, 1108], boss: '타마모 어전', u: 1, ch: [[1110, 1111], 1109, [1106, 1107, 1108]],
    c: `${qw(1110)} ${qo(1111)} 순서와 관계없이 끝내면 ${qs(1109)} 나타나고, 이것을 한 번 끝내 두면 그 뒤 최대 48시간 안에 무작위로 나타납니다. 아이콘은 미니맵에만 보이며, 나타나 있는 동안 「나마이 마을의 노파」(BNpcName 6295)가 (34.5, 13.0) 근처에 서 있습니다.`,
    n: '보상 「살생석 조각」(Item 20521, 교환용)' },
  { ids: [1432], boss: '아르케오타니아', ch: [1426, 1427, 1428, 1429, 1430, 1431, 1432],
    c: `「재앙의 아르케오타니아」 여섯 돌발(${q(1426)} → … → ${q(1431)})을 차례로 끝내면 나타납니다. 여러 단계는 「테우쉬 온」(BNpcName 8323)에게 말을 걸어 시작합니다. 아르케오타니아가 재출현 대기 중이면 연결이 처음부터 다시 시작됩니다.`,
    n: '보상 「아르케오타니아 뿔」(Item 27972, 교환용)' },
  { ids: [1464], boss: '어마무시', u: 1, ch: [1462, 1463, 1464],
    c: `${q(1462)} → ${qo(1463)} 끝내고 몇 분 안에 나타납니다. 어마무시가 재출현 대기 중(약 28~48시간)이면 연결이 처음부터 다시 시작됩니다.`,
    n: '보상 「어마무시의 톱니바퀴」(Item 27973, 교환용)' },
  { ids: [1763], boss: '다이바디파', ch: [1772, 1779, 1763],
    c: `${q(1772)} → ${qo(1779)} 끝내고 얼마 뒤 나타납니다. 비행 탈것이 있어야 가기 쉽고, 아이콘은 미니맵에만 보입니다. 한 번 나오면 하루 이상 지나야 다시 나타나는 것으로 보입니다.`,
    n: '보상 「다이바디파 보주」(Item 36634, 교환용)' },
  { ids: [1855], boss: '키', ch: [1843, 1844, 1855],
    c: `${q(1843)} → ${qo(1844)} 끝내고 얼마 뒤 나타납니다. 비행 탈것이 필요하고, 아이콘은 미니맵에만 보입니다. 다시 나타나기까지 약 36~72시간이 걸립니다.`,
    n: '보상 「키 볼트」(Item 36633, 교환용)' },
  { ids: [1871], boss: '토크로네', ch: [1867, 1868, 1869, 1870, 1871],
    c: `「토크로네」 네 돌발(${q(1867)} → ${q(1868)} → ${q(1869)} → ${q(1870)})을 차례로 끝내면 몇 분 안에 나타납니다. 비행 탈것이 필요합니다. 토크로네가 재출현 대기 중(약 36~72시간)이면 연결이 처음부터 다시 시작됩니다.`,
    n: '보상 「토크로네의 비늘」(Item 41803, 교환용)' },
  { ids: [1922], boss: '마술다람쥐 마이카', ch: [1920, 1921, 1922],
    c: `${q(1920)} → ${qo(1921)} 끝내면 몇 분 안에 나타납니다(가끔 더 걸립니다). 비행 탈것이 필요합니다. 재출현 대기 중(약 36~72시간)이면 연결이 처음부터 다시 시작됩니다.`,
    n: '보상 「마술다람쥐 마이카의 톱니바퀴」(Item 41804, 교환용)' },
];
// 특돌 앞 단계(별은 없음): 조건 글
const BOSS_PRE = {
  1109: { c: `${q(1110)}·${qo(1111)} 모두 끝내면 「미쿠즈메」(BNpcName 6298)가 나타나 시작됩니다. 같은 서버에서는 2시간에 한 번만 나옵니다.`, n: `끝내 두면 타마모 어전과 싸우는 ${qs(1106)} 나타날 수 있게 됩니다 · 보상 「살생석 조각」(Item 20521)`, u: 1 },
  1110: { n: `${q(1109)}의 앞 단계(「킨코」 BNpcName 6292)`, u: 1 }, 1111: { n: `${q(1109)}의 앞 단계(「긴코」 BNpcName 6291)`, u: 1 },
  1426: { n: `아르케오타니아 연결의 첫 단계 → ${q(1432)}` },
  1462: { n: `어마무시 연결의 첫 단계 → ${q(1464)}`, u: 1 },
  1772: { n: `다이바디파 연결의 첫 단계 → ${q(1763)}` },
  1843: { n: `키 연결의 첫 단계 → ${q(1855)}` },
  1867: { n: `토크로네 연결의 첫 단계 → ${q(1871)}` },
  1920: { n: `마술다람쥐 마이카 연결의 첫 단계 → ${q(1922)}` },
};

// ── 업적 이름이 돌발 목록 이름과 다를 때: 업적 번호 → 돌발 번호
const ACH_FIX = { 801: [194], 1363: [758], 3030: [1855] }; // 업적 글의 돌발 이름이 돌발 데이터 이름과 조금 다름(하늘다리의 사투 · 최신형 완전개조 기체 · 키의 기억)

// ── 고대무기
// 지역 → [고대무기 이름, relic.json 단계 번호, 재료 번호] (relic.json 에 없는 단계는 글을 직접)
const ZONE_RELIC = {
  zodiac: { label: '조디악 웨폰', stage: 3 },
  anima: { label: '아니마 웨폰', stage: 1 },
  bozja: { label: '레지스탕스 웨폰', stage: 2 },
  phantom: { label: '팬텀 웨폰', stage: 1 },
};
// relic.json 에 없는 「지역 돌발」 재료: 레지스탕스 웨폰 「보강된 법령」 단계의 앞 퀘스트(Quest 69575)에서 쓰는 기억 덩어리
const ZONE_EXTRA = {
  2406: [['레지스탕스 웨폰', '보강된 법령 단계 준비', 32957, '불길한 기억 덩어리']], 2407: [['레지스탕스 웨폰', '보강된 법령 단계 준비', 32957, '불길한 기억 덩어리']], 2408: [['레지스탕스 웨폰', '보강된 법령 단계 준비', 32957, '불길한 기억 덩어리']],
  2409: [['레지스탕스 웨폰', '보강된 법령 단계 준비', 32958, '꺼림칙한 기억 덩어리']], 2410: [['레지스탕스 웨폰', '보강된 법령 단계 준비', 32958, '꺼림칙한 기억 덩어리']], 2411: [['레지스탕스 웨폰', '보강된 법령 단계 준비', 32958, '꺼림칙한 기억 덩어리']],
};
// 공략 자료(돌발별 기록)에서 지역마다 모은 재료 번호 — relic.json 과 같아야 함
const ZONE_CHECK = {
  30: [7856], 31: [7859], 33: [7862], 34: [7853], 42: [7857], 43: [7861], 44: [7855], 45: [7852], 54: [7851], 55: [7854], 57: [7860], 350: [7858],
  2000: [13572, 31574], 2001: [13574, 31575], 2002: [13573, 31574], 2100: [13570, 31573], 2101: [13571, 31575], 2200: [13569, 31573],
  2406: [32957], 2407: [32957], 2408: [32957], 2409: [32958], 2410: [32958], 2411: [32958],
  4505: [47744], 4506: [47745], 4507: [47746], 4508: [47747], 4509: [47748], 4510: [47749],
};
// 조디악 웨폰 「아니무스」: 황도 12문서 책마다 끝내야 하는 돌발 (게임 데이터 RelicNote: 책 EventItem → Fate[0..2])
const BOOKS = {
  2001298: [480, 589, 611], 2001299: [571, 424, 633], 2001300: [521, 620, 430], 2001301: [475, 577, 540], 2001302: [569, 516, 616],
  2001303: [632, 642, 499], 2001304: [317, 604, 517], 2001305: [552, 486, 628], 2001306: [493, 587, 543],
};

// ── 이벤트 · 퀘스트 돌발
const EVENT = [532, 533, 534, 535, 536, 537, 538, 651, 652, 653, 654, 655, 656, 660, 666, 672, 674, 689, 701, 702, 703, 704, 705, 706, 707, 708, 709, 717,
  911, 912, 913, 914, 915, 916, 917, 918, 932, 933, 934, 945, 1321, 1322, 1323, 1324, 1325, 1387, 1409, 1596, 1710];
const RETIRED = [532, 533, 534, 535, 536, 537, 538]; // 지난 이벤트(지금은 나오지 않음)
const QUEST = {
  336: { c: '퀘스트 「회자되는 이유」(Quest 66976) 진행 중에만 나타납니다.' },
  935: { c: '퀘스트 「별의 노래」(Quest 67742) 진행 중에만 나타납니다.', ev: 1 },
};
const QUEST_NOTE = {
  508: '퀘스트 「고대 알라그 문명의 유산」(Quest 66735) 진행에 쓰였던 돌발입니다', 558: '퀘스트 「고대 알라그 문명의 유산」(Quest 66735) 진행에 쓰였던 돌발입니다',
  578: '퀘스트 「고대 알라그 문명의 유산」(Quest 66735) 진행에 쓰였던 돌발입니다', 599: '퀘스트 「고대 알라그 문명의 유산」(Quest 66735) 진행에 쓰였던 돌발입니다',
  555: '퀘스트 「수수께끼의 사건해결사」(Quest 66740) 진행에 쓰이는 돌발입니다',
};

// ── 모아 두면 좋은 보상(꼬마 친구 · 탈것 · 카드 · 악보 · 갑주 · 무기) — 두 자료 모두 있으면 u 없음
const REWARD = {
  194: ['꼬마 친구 「꼬마 청설모」(Item 6174)', 1], 218: ['꼬마 친구 「애송이버섯」(Item 6175)', 1], 335: ['꼬마 친구 「아기 게」(Item 6195)'],
  507: ['꼬마 친구 「통통푸크」(Item 6192)', 1], 647: ['꼬마 친구 「아기 임프」(Item 6179)'],
  855: ['탈것 「노다지」(Item 12069)'], 871: ['초코보 갑주 「이슈가르드 경갑주」(Item 12077)'], 1194: ['초코보 갑주 「알라미고 갑주」(Item 20559) · 금메달 필요'],
  838: ['카드 「카드: 뚱보초코보」(Item 12273)'], 872: ['카드 「카드: 검은미늘」(Item 14194)'], 873: ['카드 「카드: 검은미늘」(Item 14194)'], 874: ['카드 「카드: 검은미늘」(Item 14194)'],
  1267: ['카드 「카드: 매머드」(Item 20245)'], 1277: ['카드 「카드: 포배드」(Item 20246)'],
  1129: ['「오케스트리온 악보: Beyond the Wall」(Item 17857)'], 1172: ['「오케스트리온 악보: Liquid Flame」(Item 17858)'],
  1238: ['무기 「키도우마루」(Item 20523)'], 758: ['「키키룬 귀걸이」(Item 12986)'], 793: ['「베히모스 귀걸이」(Item 12985)'],
};
// 그 밖의 보상 메모(태그 없음)
const NOTE = {
  557: '보상 「불꽃송곳니 목걸이」(Item 7001)', 572: '보상 「산호 팔찌」(Item 7798)', 574: '보상 「산호 반지」(Item 7804)', 575: '보상 「산호 목걸이」(Item 7805)',
  586: '보상 「대형 미스릴 주화」(Item 7797)', 597: '보상 「대형 강철 주화」(Item 7802)', 700: '보상 「대형 호박금 주화」(Item 7803)',
  691: '보상 「프로토 아머 인증 열쇠」(Item 7002)', 692: '보상 「카프레의 엄니」(Item 7003)',
};

// ════════ 만들기
const AJ = J('data/ach.json');
const ACH = new Map(AJ.A.map(a => [a[0], a]));
const RJ = J('data/quest/relic.json');
const ZONES = J('data/mob/zones.json').Z;
const zko = {}; ZONES.forEach(z => { zko[z.ko] = z.id; });
const warn = [];

// 1) 연결
for (const ch of CHAINS) {
  const ids = flat(ch.steps).concat(ch.extra || []);
  ids.forEach((id, k) => {
    if (!nm(id)) throw new Error('이름 없는 돌발 ' + id);
    const e = tag(id, '연결'); e.ch = ch.steps; if (ch.u) e.u = 1;
    let c = ch.c && ch.c[id];
    if (c === undefined) {
      const pos = ch.steps.findIndex(x => (Array.isArray(x) ? x.includes(id) : x === id));
      if (pos > 0) { const p = ch.steps[pos - 1]; c = `${(Array.isArray(p) ? p : [p]).map(q).join('·')} 다음에 이어서 나타납니다.`; }
    }
    if (c) setC(id, c);
  });
}
// 2) 특돌
for (const b of BOSS) {
  for (const id of b.ids) {
    const e = ent(id);
    if (b.star !== 0) { tag(id, '특돌'); e.s = 1; } else tag(id, '연결');
    e.c = b.c; if (b.ch) { e.ch = b.ch; tag(id, '연결'); }
    addN(id, b.n); if (b.u) e.u = 1; else delete e.u;
  }
}
for (const [id, p] of Object.entries(BOSS_PRE)) { const e = tag(+id, '연결'); if (p.c) e.c = p.c; if (p.n) addN(+id, p.n); if (p.u) e.u = 1; }
// 특돌 연결 줄을 앞 단계에도
for (const b of BOSS) if (b.ch) for (const id of flat(b.ch)) { const e = ent(id); if (!e.ch) e.ch = b.ch; if (!e.t.includes('연결')) e.t.push('연결'); if (!e.c && !e.s) { const pos = b.ch.findIndex(x => (Array.isArray(x) ? x.includes(id) : x === id)); if (pos > 0) { const pv = b.ch[pos - 1]; e.c = `${(Array.isArray(pv) ? pv : [pv]).map(q).join('·')} 다음에 이어서 나타납니다.`; } } }

// 3) 업적: 「돌발 임무 '이름'…」 업적
const koToIds = {}; for (const [id, f] of Object.entries(FATE)) (koToIds[f.ko] || (koToIds[f.ko] = [])).push(+id);
for (const [id, k] of Object.entries(KO_EXTRA)) (koToIds[k] || (koToIds[k] = [])).push(+id);
let achN = 0;
for (const a of AJ.A) {
  const d = a[3] || '';
  if (!/^돌발 임무 /.test(d) || !/최고 평가로 완료/.test(d)) continue;
  const names = [...d.matchAll(/'([^']+)'/g)].map(m => m[1]);
  let ids = ACH_FIX[a[0]] || names.flatMap(n => koToIds[n] || []);
  if (!ids.length) { warn.push(`업적 ${a[0]} ${a[2]}: 돌발 이름을 못 찾음 (${names.join(', ')})`); continue; }
  for (const id of ids) { const e = tag(id, '업적'); e.s = 1; e.a = a[0]; }
  achN++;
}
// 4) 고대무기
const relicByZone = {};
for (const se of RJ.series) {
  const cfg = ZONE_RELIC[se.key]; if (!cfg) continue;
  const st = se.stages.find(s => s.n === cfg.stage);
  for (const m of st.mats || []) for (const s of m.src || []) {
    if (s.type !== 'fate' || !s.where) continue;
    const z = zko[s.where]; if (!z) { warn.push('relic 지역 이름 못 맞춤: ' + s.where); continue; }
    (relicByZone[z] || (relicByZone[z] = [])).push([cfg.label, st.ko + ' 단계', m.id, m.ko]);
  }
}
for (const [z, L] of Object.entries(ZONE_EXTRA)) (relicByZone[z] || (relicByZone[z] = [])).push(...L);
for (const [z, want] of Object.entries(ZONE_CHECK)) {
  const got = (relicByZone[z] || []).map(x => x[2]).sort((a, b) => a - b), w = [...want].sort((a, b) => a - b);
  if (got.join() !== w.join()) throw new Error(`고대무기 재료가 자료끼리 다름: 지역 ${z} relic.json=${got} 확인=${w}`);
}
const skipRelic = new Set([...EVENT, ...Object.keys(QUEST).map(Number)]);
const relicTxt = L => '고대무기 · ' + L.map(([w, s, , ko]) => `${w} ${s} (${ko})`).join(' / ');
for (const [id, f] of Object.entries(FATE)) {
  const L = relicByZone[f.z]; if (!L || skipRelic.has(+id)) continue;
  const e = tag(+id, '고대무기'); e.r = relicTxt(L);
}
const bookKo = {}; for (const se of RJ.series) for (const st of se.stages) for (const m of st.mats || []) bookKo[m.id] = m.ko;
for (const [ev, ids] of Object.entries(BOOKS)) {
  if (!bookKo[ev]) throw new Error('책 이름 없음 ' + ev);
  for (const id of ids) {
    if (!FATE[id]) { warn.push('책 돌발이 목록에 없음 ' + id); continue; }
    const e = tag(id, '고대무기'), t = `조디악 웨폰 아니무스 단계 (「${bookKo[ev]}」 과제 돌발)`;
    e.r = e.r ? e.r + ' / ' + t : '고대무기 · ' + t;
  }
}
// 5) 이벤트 · 퀘스트
for (const id of EVENT) { const e = tag(id, '이벤트'); setC(id, RETIRED.includes(id) ? '지난 기간 한정 이벤트의 돌발로, 지금은 나타나지 않습니다.' : '기간 한정 이벤트 때만 나타납니다. 평소에는 나타나지 않습니다.'); if (RETIRED.includes(id)) e.u = 1; }
for (const [id, v] of Object.entries(QUEST)) { tag(+id, '퀘스트'); if (v.ev) tag(+id, '이벤트'); setC(+id, v.c); }
for (const [id, s] of Object.entries(QUEST_NOTE)) { tag(+id, '퀘스트'); addN(+id, s); }
// 6) 보상
for (const [id, [s, u]] of Object.entries(REWARD)) { const e = tag(+id, '보상'); addN(+id, '보상 ' + s); if (u) e.u = 1; }
for (const [id, s] of Object.entries(NOTE)) addN(+id, s);

// 정리: 태그 순서 · 빈 칸 지우기 · 별
const ORDER = ['특돌', '업적', '연결', '고대무기', '보상', '이벤트', '퀘스트'];
const f = {};
for (const id of Object.keys(OUT).map(Number).sort((a, b) => a - b)) {
  const e = OUT[id];
  e.t.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  if (e.a && !ACH.has(e.a)) throw new Error('업적 번호 없음 ' + e.a);
  const o = { t: e.t };
  // 글 속 게임 데이터 번호 표시(확인용)는 데이터에서 뺌
  const strip = x => x.replace(/\((?:Weather|Item|BNpcName|Quest) \d+\)/g, '').replace(/\((?:Weather|Item|BNpcName|Quest) \d+, /g, '(').replace(/ (?:Weather|Item|BNpcName|Quest) \d+/g, '').replace(/ {2,}/g, ' ').replace(/ ([.,)])/g, '$1');
  if (e.c) e.c = strip(e.c); if (e.n) e.n = strip(e.n);
  if (e.s) o.s = 1; if (e.c) o.c = e.c; if (e.ch) o.ch = e.ch; if (e.a) o.a = e.a; if (e.r) o.r = e.r; if (e.n) o.n = e.n; if (e.u) o.u = 1;
  f[id] = o;
}
// nm: 돌발 탭 목록에 없는 연결 단계 이름(연결 보기에서 씀) · an: 업적 이름
const nmOut = {}; for (const o of Object.values(f)) for (const id of flat(o.ch || [])) if (!FATE[id]) nmOut[id] = nm(id);
const anOut = {}; for (const o of Object.values(f)) if (o.a) anOut[o.a] = ACH.get(o.a)[2];
fs.writeFileSync(path.join(R, 'data/mob/fate-meta.json'), JSON.stringify({ v: 1, f, nm: nmOut, an: anOut }));
const cnt = {}; for (const o of Object.values(f)) for (const t of o.t) cnt[t] = (cnt[t] || 0) + 1;
const inList = Object.keys(f).filter(id => FATE[id]).length;
console.log(`돌발 ${Object.keys(f).length}개(목록에 있는 것 ${inList}) · 별 ${Object.values(f).filter(o => o.s).length} · 업적 ${achN}개`, cnt);
if (warn.length) console.log('확인할 것:\n  ' + warn.join('\n  '));
