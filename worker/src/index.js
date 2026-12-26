/* 잼킨 계정 · 권한 서버 (Cloudflare Workers + D1)
 *
 * 사이트(정적 파일)는 그대로 GitHub Pages 에 있고, 이 Worker 는 「누가 들어올 수 있나 · 무엇을 볼 수 있나」만 맡아요.
 * - 비밀번호: PBKDF2-SHA256 (사람마다 다른 salt) · 비교는 일정 시간 비교
 * - 로그인 표: HMAC 서명 토큰 (비밀값 SESSION_SECRET) · 30일 · 요청마다 확인 (정지된 계정 · 비밀번호 초기화 뒤 옛 토큰은 거절)
 * - 첫 운영자: 비밀값 OWNER_SETUP_CODE 를 가입할 때 같이 넣으면 바로 주인
 * - 역할: 주인(is_owner) · 수호자(기본) + 공대마다 공대원 / 공대장 (users.squads = {"공대id":"member"|"lead"})
 * - 공대 열쇠: 공대마다 따로. 비밀값 SQUAD_SEED 에서 HMAC-SHA256(SQUAD_SEED, 'jamkeon-squad-v1:' + 공대id) 로 만듦
 *   /api/me 는 그 사람이 속한 공대의 열쇠만 내려줌 · 주인은 전부 + 예전 공용 열쇠(SQUAD_KEY, 옮기기용)
 * - 공대 안 이름(users.raid_name): 전투 기록 속 캐릭터 이름 — 닉네임과 다를 때 주인이 이어 줌 (「내 점수만」의 「나」)
 * 비밀값은 코드에 없어요. 대시보드(Settings › Variables and Secrets) 또는 `wrangler secret put` 으로만 넣어요 (worker/README.md).
 */

export const ROLES = ['guard', 'sqm', 'sql'];
export const ROLE_KO = { guard: '수호자', sqm: '공대원', sql: '공대장' };
/* 우리 부대만 보는 묶음(연말 앨범): 권한 표의 「우연 부대원」 열만 씀. 부대원이 아니면 다른 열 · 사람별 칸이 어떻든 늘 숨김 (주인은 늘 쓰기)
 * 부대원 = 관리 › 부대 에서 이름에 「우연」이 든 부대에 넣은 사람 */
export const FC_ROLE = 'fcm', FC_NAME = '우연', FC_ONLY = ['album'];
const COLS = [...ROLES, FC_ROLE], COL_KO = { ...ROLE_KO, fcm: '우연 부대원' }; // 권한 표의 열
const fcOnly = k => FC_ONLY.includes(String(k).split('.')[0]);
export const SQ_ROLES = ['sqm', 'sql'];          // 기록 범위는 공대 역할에만
const SQ_OF = { member: 'sqm', lead: 'sql' };   // users.squads 값 → 권한 표 열
export const SERVERS = ['모그리', '초코보', '카벙클', '톤베리', '펜리르'];
export const JOBS = ['목수', '대장장이', '갑주제작', '보석공예', '가죽공예', '재봉사', '연금술사', '요리사', '광부', '원예가', '어부'];
const LV = ['h', 'v', 'w'];
// 무거운 개인 기록(업적 체크)은 /api/me · /api/prefs 응답에서 뺌 — 따로 /api/ach 로만 주고받음
const slimPrefs = p => { const o = Object.assign({}, p); delete o.dy; delete o.dyt; delete o.ph; delete o.pht; delete o.ms; delete o.mst; delete o.bk; delete o.bkt; delete o.ach; delete o.achf; delete o.acht; delete o.gc; delete o.gl; delete o.gt; delete o.gh; delete o.qr; delete o.qm; delete o.qt; delete o.gm; delete o.gr; delete o.gmt; delete o.sb; delete o.sbt; delete o.fe; delete o.fet; delete o.mh; delete o.mht; delete o.hp; delete o.hd; delete o.ht; delete o.hc; delete o.ho; delete o.mb; delete o.mbt; delete o.cl; delete o.clt; return o; };

/* 메뉴 · 탭 하나하나 (관리 화면의 권한 표 순서 그대로)
 * g: 큰 메뉴(묶음) · p: 위 칸(바꾸면 아래 칸이 같이 바뀜) · d: [수호자, 공대원, 공대장] 기본값 (h 숨김 · v 보기 · w 쓰기)
 * 공대원 · 공대장 열은 그 공대에 하나라도 속한 사람에게 더해져요 (가장 넓은 값). 공격대에 전투 담기는 주인만 (표에 없음) */
export const PERMS = [
  { k: 'notes', g: 1, t: '공략' },
  { k: 'notes.view', p: 'notes', t: '토벌전·레이드 공략 보기', d: ['v', 'v', 'v'] },
  { k: 'notes.3d', p: 'notes', t: '3D 공략 재생', d: ['v', 'v', 'v'] },
  { k: 'review', g: 1, t: '공격대' },
  { k: 'review.squad', p: 'review', t: '공격대 (내가 속한 공대만)', d: ['h', 'v', 'v'] },
  { k: 'fight.basic', p: 'review.squad', t: '공격대 › 전투 리포트·개인 코칭', d: ['h', 'v', 'v'] },
  { k: 'fight.timeline', p: 'review.squad', t: '공격대 › 타임라인·리플레이', d: ['h', 'v', 'v'] },
  { k: 'fight.tutor', p: 'review.squad', t: '공격대 › 1:1 과외 (단기속성반·장기집중반)', d: ['h', 'v', 'v'] },
  { k: 'fight.fb', p: 'review.squad', t: '공격대 › 파티 피드백', d: ['h', 'v', 'v'] },
  { k: 'fight.prog', p: 'review.squad', t: '공격대 › 공대 발전노트', d: ['h', 'v', 'v'] },
  { k: 'review.board', p: 'review', t: '전략게시판', d: ['h', 'v', 'w'] },
  { k: 'review.dash', p: 'review', t: '대시보드 (내가 속한 공대만)', d: ['h', 'v', 'v'] },
  { k: 'review.logs', p: 'review', t: '내 기록 (ACT 연결)', d: ['h', 'h', 'h'] },
  { k: 'review.live', p: 'review', t: '설정 › 실시간', d: ['h', 'h', 'h'] },
  { k: 'review.share', p: 'review', t: '피드백 공유 링크 만들기', d: ['h', 'h', 'w'] },
  { k: 'market', g: 1, t: '장터' },
  { k: 'market.price', p: 'market', t: '시세 검색', d: ['v', 'v', 'v'] },
  { k: 'market.craft', p: 'market', t: '제작 수익', d: ['v', 'v', 'v'] },
  { k: 'market.gather', p: 'market', t: '채집', d: ['v', 'v', 'v'] },
  { k: 'market.exchange', p: 'market', t: '교환', d: ['v', 'v', 'v'] },
  { k: 'market.track', p: 'market', t: '재료 트래킹', d: ['v', 'v', 'v'] },
  { k: 'market.favcart', p: 'market', t: '즐겨찾기 · 장바구니', d: ['w', 'w', 'w'] },
  { k: 'market.set', p: 'market', t: '내 설정 (직업 레벨)', d: ['w', 'w', 'w'] },
  // 부대 함께 팔기 (2026-12 추가) — 저장된 표에 이 키가 없으면 아래 기본값. DB 바꿀 것 없음 (부대 목록은 settings · 내 집사는 prefs.ret)
  { k: 'market.fc', p: 'market', t: '우리 부대 (함께 팔기 · 집사 등록)', d: ['w', 'w', 'w'] },
  // 채집 도우미 (2026-12 추가) — 저장된 표 · 사람별 칸에 이 키가 없으면 아래 기본값을 씀 (cleanMatrix · baseOf). DB 바꿀 것 없음
  { k: 'gath', g: 1, t: '채집 도우미' },
  { k: 'gath.timed', p: 'gath', t: '시간제 채집 (지금·곧 · 전체 목록 · 즐겨찾기)', d: ['v', 'v', 'v'] },
  { k: 'gath.alarm', p: 'gath', t: '내 알람', d: ['v', 'v', 'v'] },
  { k: 'gath.fish', p: 'gath', t: '도감 (낚시 · 광부 · 원예)', d: ['v', 'v', 'v'] },
  { k: 'gath.crystal', p: 'gath', t: '크리스탈 루트', d: ['v', 'v', 'v'] },
  { k: 'gath.dmc', p: 'gath', t: '암흑물질', d: ['v', 'v', 'v'] },
  { k: 'gath.ocean', p: 'gath', t: '먼바다 낚시', d: ['v', 'v', 'v'] },
  { k: 'gath.oach', p: 'gath', t: '먼바다 업적 가이드', d: ['v', 'v', 'v'] },
  { k: 'gath.intu', p: 'gath', t: '직감 낚시', d: ['v', 'v', 'v'] },
  { k: 'gath.wx', p: 'gath', t: '날씨 (기타 화면에 있음)', d: ['v', 'v', 'v'] },
  { k: 'gath.craft', p: 'gath', t: '제작 도우미', d: ['v', 'v', 'v'] },
  { k: 'gath.craftsync', p: 'gath', t: '제작 도우미 리스트 계정에 저장', d: ['w', 'w', 'w'] },
  { k: 'gath.sync', p: 'gath', t: '도감 체크 계정에 저장 (낚시 · 광부 · 원예)', d: ['w', 'w', 'w'] },
  // 보물지도 (2026-12 추가) — 채집 도우미처럼 저장된 표에 이 키가 없으면 아래 기본값을 씀. DB 바꿀 것 없음
  { k: 'tmap', g: 1, t: '보물지도' },
  { k: 'tmap.gath', p: 'tmap', t: '지도 채집하기', d: ['v', 'v', 'v'] },
  { k: 'tmap.spot', p: 'tmap', t: '상자 위치 찾기', d: ['v', 'v', 'v'] },
  { k: 'tmap.kind', p: 'tmap', t: '지도 종류', d: ['v', 'v', 'v'] },
  { k: 'tmap.reward', p: 'tmap', t: '보상 · 시세', d: ['v', 'v', 'v'] },
  { k: 'tmap.ach', p: 'tmap', t: '업적', d: ['v', 'v', 'v'] },
  // 업적 백과 (2027-01 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 체크 기록은 prefs.ach (본인 것만 · /api/me 에는 안 실음)
  { k: 'ach', g: 1, t: '업적' },
  { k: 'ach.view', p: 'ach', t: '업적 백과 (보기 · 이 브라우저에 체크)', d: ['v', 'v', 'v'] },
  { k: 'ach.sync', p: 'ach', t: '업적 체크 계정에 저장', d: ['w', 'w', 'w'] },
  // 수첩 (2027-01 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 본 곳 체크는 prefs.gs (도감 체크와 같은 /api/gath 로 · 본인 것만)
  { k: 'book', g: 1, t: '수첩' },
  { k: 'book.sslog', p: 'book', t: '탐험수첩', d: ['v', 'v', 'v'] },
  { k: 'book.sync', p: 'book', t: '수첩 · 우호부족 체크 계정에 저장', d: ['w', 'w', 'w'] },
  { k: 'book.hunt', p: 'book', t: '토벌수첩', d: ['v', 'v', 'v'] },
  { k: 'book.craft', p: 'book', t: '제작수첩', d: ['v', 'v', 'v'] },
  { k: 'book.coll', p: 'book', t: '수집 도감', d: ['v', 'v', 'v'] },
  { k: 'book.card', p: 'book', t: '카드첩', d: ['v', 'v', 'v'] },
  // 마물사전 (2027-01 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 보기만 (저장하는 것 없음) · 토벌수첩 체크는 book.sync 로 prefs.gh
  { k: 'mob', g: 1, t: '마물사전' },
  { k: 'mob.find', p: 'mob', t: '검색 · 지역 출현 지점', d: ['v', 'v', 'v'] },
  { k: 'mob.zone', p: 'mob', t: '돌발', d: ['v', 'v', 'v'] },
  { k: 'mob.hunt', p: 'mob', t: 'S급 소환', d: ['v', 'v', 'v'] },
  { k: 'mob.sync', p: 'mob', t: 'A·B급 체크 계정에 저장', d: ['w', 'w', 'w'] },
  // 잠수함 (2027-01 추가) — 입력값은 브라우저에만 저장
  { k: 'sub', g: 1, t: '잠수함' },
  { k: 'sub.route', p: 'sub', t: '루트 추천', d: ['v', 'v', 'v'] },
  { k: 'sub.alarm', p: 'sub', t: '귀환 알람', d: ['v', 'v', 'v'] },
  { k: 'sub.sync', p: 'sub', t: '계정에 저장', d: ['w', 'w', 'w'] },
  // 부대 잠수함 4척 (이름 · 랭크 · 부품) — 같은 부대 사람끼리 한 벌을 같이 봄 · 'v' 보기 · 'w' 고치기 (settings 'fcsub:<부대 id>')
  { k: 'sub.fc', p: 'sub', t: '부대 잠수함 같이 쓰기', d: ['v', 'w', 'w'] },
  // 잠수함 제작 표 (부대원끼리 실시간으로 같이 씀 · 표는 실시간 서버 live/ 에 있고 여기서는 누구인지만 알려 줌) — 'v' 보기 · 'w' 맡기 · 고치기
  { k: 'sub.make', p: 'sub', t: '잠수함 제작 표 같이 쓰기 (부대원끼리)', d: ['w', 'w', 'w'] },
  // 퀘스트 (2027-01 추가) — 고대무기 진행 · 계정 저장은 quest.sync
  { k: 'quest', g: 1, t: '퀘스트' },
  { k: 'quest.relic', p: 'quest', t: '고대무기', d: ['v', 'v', 'v'] },
  { k: 'quest.tool', p: 'quest', t: '채집 제작 전설도구', d: ['v', 'v', 'v'] },
  { k: 'quest.ult', p: 'quest', t: '절 무기', d: ['v', 'v', 'v'] },
  { k: 'quest.jobgear', p: 'quest', t: '잡룩', d: ['v', 'v', 'v'] },
  { k: 'quest.bq', p: 'quest', t: '중요 퀘스트', d: ['v', 'v', 'v'] },
  { k: 'quest.unlock', p: 'quest', t: '콘텐츠 해금', d: ['v', 'v', 'v'] },
  { k: 'quest.msq', p: 'quest', t: '메인퀘스트', d: ['v', 'v', 'v'] },
  { k: 'quest.tribe', p: 'quest', t: '우호부족', d: ['v', 'v', 'v'] },
  { k: 'quest.dol', p: 'quest', t: '채집·제작 퀘스트', d: ['v', 'v', 'v'] },
  { k: 'quest.sync', p: 'quest', t: '퀘스트 진행 계정에 저장', d: ['w', 'w', 'w'] },
  // 특수필드 (2027-01 추가) — 딥던전 · 에우레카 · 보즈야 · 초승달 · 잡은 마물 계정 저장은 field.sync
  { k: 'field', g: 1, t: '특수필드' },
  { k: 'field.eureka', p: 'field', t: '에우레카', d: ['v', 'v', 'v'] },
  { k: 'field.bz', p: 'field', t: '보즈야', d: ['v', 'v', 'v'] },
  { k: 'field.cr', p: 'field', t: '초승달', d: ['v', 'v', 'v'] },
  { k: 'field.dd', p: 'field', t: '딥던전', d: ['v', 'v', 'v'] },
  { k: 'field.sync', p: 'field', t: '계정에 저장', d: ['w', 'w', 'w'] },
  // 장비 (2027-01 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 내 세트는 prefs.gm (본인 것만 · /api/me 에는 안 실음)
  { k: 'gear', g: 1, t: '직업' },
  { k: 'gear.calc', p: 'gear', t: '계산표 편집 (내 장비 넣기)', d: ['w', 'w', 'w'] },
  { k: 'gear.bis', p: 'gear', t: 'BiS 주소로 불러오기', d: ['w', 'w', 'w'] },
  { k: 'gear.save', p: 'gear', t: '내 장비 계정에 저장', d: ['w', 'w', 'w'] },
  // 기타 (2027-01 추가) — 다른 게시판에 안 들어가는 도우미 모음
  { k: 'etc', g: 1, t: '기타' },
  { k: 'etc.macro', p: 'etc', t: '매크로', d: ['v', 'v', 'v'] },
  { k: 'etc.dye', p: 'etc', t: '초코보 염색 도우미', d: ['v', 'v', 'v'] },
  { k: 'etc.phr', p: 'etc', t: '상용구 사전', d: ['v', 'v', 'v'] },
  { k: 'etc.sync', p: 'etc', t: '초코보 염색 · 내 상용구 계정에 저장', d: ['w', 'w', 'w'] },
  // 숙제 (2027-01 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 고른 숙제·체크는 prefs.hp · prefs.hd (본인 것만 · /api/me 에는 안 실음)
  { k: 'hw', g: 1, t: '숙제' },
  { k: 'hw.view', p: 'hw', t: '숙제 보기 (이 브라우저에 체크)', d: ['v', 'v', 'v'] },
  { k: 'hw.sync', p: 'hw', t: '고른 숙제 · 체크 계정에 저장', d: ['w', 'w', 'w'] },
  { k: 'hw.fc', p: 'hw', t: '패션체크 탭 보기', d: ['v', 'v', 'v'] },
  // 검색 (2026-12 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 못 보는 게시판의 결과는 화면에서 빠짐 (저장하는 것 없음)
  { k: 'find', g: 1, t: '검색' },
  { k: 'find.use', p: 'find', t: '검색 쓰기', d: ['v', 'v', 'v'] },
  // 연말 앨범 (2026-12 추가) — 저장된 표에 이 키가 없으면 아래 기본값. 내용은 settings 'alb:…' 에 (DB 바꿀 것 없음)
  { k: 'album', g: 1, t: '연말 앨범' }, // 우연 부대원만 (FC_ONLY) — d 의 네 번째가 부대원 기본값
  { k: 'album.view', p: 'album', t: '앨범 보기 (숫자 · 올해 돌아보기)', d: ['h', 'h', 'h', 'v'] },
  { k: 'album.sv', p: 'album', t: '앙케이트 결과 보기', d: ['h', 'h', 'h', 'v'] },
  { k: 'album.rp', p: 'album', t: '롤링페이퍼 보기', d: ['h', 'h', 'h', 'v'] },
  { k: 'album.ev', p: 'album', t: '연표에 행사 적기 · 사진 붙이기', d: ['h', 'h', 'h'] },
  { k: 'album.edit', p: 'album', t: '숫자 · 앙케이트 · 롤링페이퍼 넣기', d: ['h', 'h', 'h'] },

  { k: 'admin', g: 1, t: '관리' },
  { k: 'admin.users', p: 'admin', t: '가입 수락 · 권한 표', d: ['h', 'h', 'h'] }
];
const WAS = { 'etc.macro': ['gear.macro', 'book.macro'] }; // 자리를 옮긴 칸: 예전 이름으로 저장해 둔 권한을 그대로 이어받음
const wasOf = (o, k) => o[k] || (WAS[k] || []).map(x => o[x]).find(Boolean);
export const LEAVES = PERMS.filter(p => !p.g).map(p => p.k);

/* 기록 범위 (공대원 · 공대장만): 탭을 볼 수 있어도 「누구의 점수 · 과외」를 보는지. d: [공대원, 공대장] */
export const SCOPES = [
  { k: 'score', t: '점수 (개인 점수 · 순위)', o: [['mine', '내 점수만'], ['all', '공대원 전부']], d: ['mine', 'all'] },
  { k: 'tutor', t: '1:1 과외 · 개인 코칭', o: [['mine', '내 것만'], ['all', '공대원 전부']], d: ['mine', 'all'] }
];

export const DEFAULT_ITER = 30000;          // PBKDF2 반복 횟수 (무료 요금제 CPU 10ms 안쪽 · 사람마다 저장돼서 나중에 올려도 됨)
const MAX_ITER = 100000;                     // Workers 가 허용하는 최대
const TOKEN_DAYS = 30;
const SITES = ['https://serendipedia.com', 'https://www.serendipedia.com', 'https://froggy789.github.io']; // 새 주소 · 옛 주소 (둘 다 받음)

/* ---------- 작은 도구 ---------- */
const te = new TextEncoder();
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64u = u8 => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
const now = () => Math.floor(Date.now() / 1000);
function eqBytes(a, b) { // 일정 시간 비교
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
const eqStr = (a, b) => eqBytes(te.encode(String(a)), te.encode(String(b)));

class HttpError extends Error { constructor(status, code, msg) { super(msg || code); this.status = status; this.code = code; } }
const bad = (code, msg) => new HttpError(400, code, msg);

/* ---------- 비밀번호 ---------- */
async function pbkdf2(pw, salt, iter) {
  const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, k, 256));
}
export async function hashPw(pw, iter) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { hash: b64(await pbkdf2(pw, salt, iter)), salt: b64(salt), iter };
}
async function checkPw(pw, u) { return eqBytes(await pbkdf2(pw, unb64(u.pw_salt), u.pw_iter), unb64(u.pw_hash)); }
function tempPw() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(r, x => A[x % A.length]).join('');
}

/* ---------- 로그인 표 (토큰) ---------- */
async function hmacKey(env) {
  if (!env.SESSION_SECRET || String(env.SESSION_SECRET).length < 16) throw new HttpError(500, 'not_configured', '서버 설정(SESSION_SECRET)이 아직 없어요');
  return crypto.subtle.importKey('raw', te.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function makeToken(env, u) {
  const body = b64u(te.encode(JSON.stringify({ u: u.id, v: u.token_ver || 0, e: now() + TOKEN_DAYS * 86400 })));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(env), te.encode(body)));
  return body + '.' + b64u(sig);
}
async function readToken(env, t) {
  const m = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(t || '')); if (!m) return null;
  let ok = false; try { ok = await crypto.subtle.verify('HMAC', await hmacKey(env), unb64u(m[2]), te.encode(m[1])); } catch (e) { if (e instanceof HttpError) throw e; return null; }
  if (!ok) return null;
  let p; try { p = JSON.parse(new TextDecoder().decode(unb64u(m[1]))); } catch (e) { return null; }
  if (!p || typeof p.u !== 'number' || !(p.e > now())) return null;
  return p;
}

/* ---------- 설정 (역할 기본값 · 기록 범위) ---------- */
async function getSetting(env, k) { const r = await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first(); if (!r) return null; try { return JSON.parse(r.v); } catch (e) { return null; } }
async function putSetting(env, k, v) { await env.DB.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, JSON.stringify(v)).run(); }
export function defaultMatrix() { const o = {}; COLS.forEach((r, i) => { o[r] = {}; PERMS.forEach(p => { if (!p.g) o[r][p.k] = p.d[i] || 'h'; }); }); return o; }
export function defaultScopes() { const o = {}; SQ_ROLES.forEach((r, i) => { o[r] = {}; SCOPES.forEach(s => { o[r][s.k] = s.d[i]; }); }); return o; }
function cleanMatrix(m) {
  const d = defaultMatrix(), o = {};
  COLS.forEach(r => { o[r] = {}; LEAVES.forEach(k => { const v = m && m[r] && wasOf(m[r], k); o[r][k] = fcOnly(k) !== (r === FC_ROLE) ? 'h' : LV.includes(v) ? v : d[r][k]; }); });
  return o;
}
function cleanScopes(m) {
  const d = defaultScopes(), o = {};
  SQ_ROLES.forEach(r => { o[r] = {}; SCOPES.forEach(s => { const v = m && m[r] && m[r][s.k]; o[r][s.k] = s.o.some(x => x[0] === v) ? v : d[r][s.k]; }); });
  return o;
}
function cleanOverrides(m) { const o = {}; if (m && typeof m === 'object') LEAVES.forEach(k => { const v = wasOf(m, k); if (LV.includes(v)) o[k] = v; }); return o; }
// 설정 이름에 2 를 붙임: 예전(방문자 · 공대원 · 운영진) 표는 새 역할과 맞지 않아 쓰지 않아요
const matrix = async env => cleanMatrix(await getSetting(env, 'roles2'));
const scopes = async env => cleanScopes(await getSetting(env, 'scopes2'));
const BOOK_MAX = { cr: 8000, cs: 3000, cb: 3000, cm: 1500, cc: 2000, co: 2500, cd: 1500, tr: 200, cg: 1500, cf: 2000 }; // 수첩 체크 묶음마다 담을 수 있는 개수
// 내 기록(prefs)은 한 덩어리라서 바뀐 칸만 고침: 숙제와 업적처럼 거의 같은 때 저장돼도 서로 덮지 않게
async function putPrefs(env, u, p) {
  const o = parseJ(u.prefs, {}), set = [], del = [], K = k => '$."' + k.replace(/["\\]/g, '') + '"';
  for (const k of Object.keys(p)) { const v = JSON.stringify(p[k]); if (v !== undefined && v !== JSON.stringify(o[k])) set.push(K(k), v); }
  for (const k of Object.keys(o)) if (p[k] === undefined) del.push(K(k));
  if (!set.length && !del.length) return;
  if (set.length > 24 || del.length > 24) { await env.DB.prepare('UPDATE users SET prefs = ? WHERE id = ?').bind(JSON.stringify(p), u.id).run(); return; } // 함수 하나에 넣을 수 있는 개수(32) 안쪽
  let q = "CASE WHEN json_valid(prefs) THEN prefs ELSE '{}' END"; if (del.length) q = `json_remove(${q}${', ?'.repeat(del.length)})`; if (set.length) q = `json_set(${q}${', ?, json(?)'.repeat(set.length / 2)})`;
  await env.DB.prepare(`UPDATE users SET prefs = ${q} WHERE id = ?`).bind(...del, ...set, u.id).run();
}
const parseJ = (s, d) => { try { const v = JSON.parse(s || ''); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
const GEAR_JOBS = ['PLD', 'WAR', 'DRK', 'GNB', 'WHM', 'SCH', 'AST', 'SGE', 'MNK', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR', 'BRD', 'MCH', 'DNC', 'BLM', 'SMN', 'RDM', 'PCT'];
const GEAR_SLOTS = ['wp', 'oh', 'hd', 'bd', 'hn', 'lg', 'ft', 'ea', 'nk', 'wr', 'r1', 'r2'];
const GEAR_RS = ['crt', 'dh', 'det', 'sks', 'sps', 'ten', 'pie'];
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
// 들어온 세트를 검사하면서 아는 칸만 새로 만듦 (모르는 키는 버림) — 이상하면 null
function cleanGear(j) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const my = {};
  const src = j.my && typeof j.my === 'object' && !Array.isArray(j.my) ? j.my : {};
  const keys = Object.keys(src); if (keys.length > GEAR_JOBS.length) return null;
  // 한 벌 = { n?:이름(12자), it:{ 부위:{ i, m, rs? } }, f } · 직업마다 한 벌(옛 모양) 또는 벌 목록 [한 벌 × 1~3] (새 모양)
  const oneSet = s => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
    const it = {}, si = s.it && typeof s.it === 'object' && !Array.isArray(s.it) ? s.it : {};
    for (const sl of Object.keys(si)) {
      if (!GEAR_SLOTS.includes(sl)) return null;
      const e = si[sl]; if (!e || !isInt(e.i, 1, 99999999)) return null;
      const m = Array.isArray(e.m) ? e.m : [];
      if (m.length > 5 || !m.every(c => typeof c === 'string' && /^(crt|dh|det|sks|sps|ten|pie)([1-9]|1[0-2])$/.test(c))) return null;
      const o = { i: e.i, m };
      if (e.rs != null) { if (typeof e.rs !== 'object' || Array.isArray(e.rs)) return null; o.rs = {}; for (const k of Object.keys(e.rs)) { if (!GEAR_RS.includes(k) || !isInt(e.rs[k], 0, 2000)) return null; o.rs[k] = e.rs[k]; } }
      it[sl] = o;
    }
    if (s.f != null && !isInt(s.f, 0, 99999999)) return null;
    const o = { it, f: s.f || 0 };
    if (s.n != null) { if (typeof s.n !== 'string' || s.n.length > 12 || /[\u0000-\u001f<>]/.test(s.n)) return null; const n = s.n.trim(); if (n) o.n = n; }
    return o;
  };
  for (const a of keys) {
    if (!GEAR_JOBS.includes(a)) return null;
    const s = src[a];
    if (Array.isArray(s)) {
      if (!s.length || s.length > 3) return null;
      const L = s.map(oneSet); if (L.some(x => !x)) return null;
      my[a] = L;
    } else { const o = oneSet(s); if (!o) return null; my[a] = o; }
  }
  const read = Array.isArray(j.read) ? j.read : [];
  if (read.length > 10 || !read.every(n => isInt(n, 1, 10))) return null;
  return { my, read: [...new Set(read)] };
}
// BiS 주소 → 받아 올 원본 주소 (허용한 곳만). 화면에는 사이트 이름을 쓰지 않음
function bisTarget(raw) {
  let u; try { u = new URL(String(raw || '')); } catch (e) { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const h = u.hostname.toLowerCase(), uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  // ① 장비 계획 사이트 공유 링크: https://xivgear.app/?page=sl|<uuid>  또는  ?page=bis|<job>|<name>
  if (h === 'xivgear.app' || h === 'www.xivgear.app') {
    const pg = decodeURIComponent(u.searchParams.get('page') || ''), p = pg.split('|');
    if (p[0] === 'sl' && uuid.test(p[1] || '')) return { kind: 'xg', url: 'https://storage.xivgear.app/shortlink/' + p[1].toLowerCase() };
    if (p[0] === 'bis' && /^[a-z]{3}$/i.test(p[1] || '') && /^[a-z0-9_\-]{1,40}$/i.test(p[2] || '')) return { kind: 'xg', url: `https://staticbis.xivgear.app/${p[1].toLowerCase()}/${p[2]}.json` };
    return null;
  }
  if (h === 'storage.xivgear.app') { const m = u.pathname.match(/^\/shortlink\/([0-9a-f-]{36})$/i); if (m && uuid.test(m[1])) return { kind: 'xg', url: 'https://storage.xivgear.app/shortlink/' + m[1].toLowerCase() }; return null; }
  if (h === 'staticbis.xivgear.app') { if (/^\/[a-z]{3}\/[a-z0-9_\-]{1,40}\.json$/i.test(u.pathname)) return { kind: 'xg', url: 'https://staticbis.xivgear.app' + u.pathname }; return null; }
  // ② 세트 공유 사이트: https://etro.gg/gearset/<uuid>
  if (h === 'etro.gg' || h === 'www.etro.gg') { const m = u.pathname.match(/^\/gearset\/([0-9a-f-]{36})\/?$/i); if (m && uuid.test(m[1])) return { kind: 'etro', url: `https://etro.gg/api/gearsets/${m[1].toLowerCase()}/` }; return null; }
  return null;
}

/* 공대 소속 {공대id: 'member'|'lead'} — 모르는 값 · 이상한 id 는 버림 */
const GID = /^[A-Za-z0-9_-]{1,40}$/;
export function cleanSquads(m) { const o = {}; if (m && typeof m === 'object' && !Array.isArray(m)) Object.keys(m).slice(0, 60).forEach(g => { if (GID.test(g) && (m[g] === 'member' || m[g] === 'lead')) o[g] = m[g]; }); return o; }
const squadsOf = u => cleanSquads(parseJ(u.squads, {}));
const RANK = { h: 0, v: 1, w: 2 };
// 역할 기본값: 수호자 열 + (공대원인 공대가 있으면) 공대원 열 + (공대장인 공대가 있으면) 공대장 열 중 가장 넓은 값
export function baseOf(u, M, fc) {
  const cols = [M.guard], sq = Object.values(squadsOf(u));
  if (fc === true) cols.push(M[FC_ROLE]);
  if (sq.includes('member')) cols.push(M.sqm);
  if (sq.includes('lead')) cols.push(M.sql);
  const o = {}; LEAVES.forEach(k => { o[k] = cols.reduce((m, c) => (RANK[c[k]] > RANK[m] ? c[k] : m), 'h'); });
  return o;
}
export function effective(u, M, fc) {
  const o = {};
  if (u.is_owner) { LEAVES.forEach(k => { o[k] = 'w'; }); return o; }
  const base = baseOf(u, M, fc), ov = cleanOverrides(parseJ(u.overrides, {}));
  LEAVES.forEach(k => { o[k] = fc !== true && fcOnly(k) ? 'h' : ov[k] || base[k]; });
  return o;
}
const permsOf = async (env, u) => { const [M, fc] = await Promise.all([matrix(env), inFc(env, u)]); return effective(u, M, fc); };

/* ---------- 공대 열쇠 ---------- */
// 공대마다 다른 AES-256 열쇠 = HMAC-SHA256(SQUAD_SEED, 'jamkeon-squad-v1:' + 공대id). SQUAD_SEED 는 아무에게도 내려가지 않는 비밀값
const seedOk = env => !!(env.SQUAD_SEED && String(env.SQUAD_SEED).length >= 16);
export async function squadKey(env, gid) {
  if (!seedOk(env) || !GID.test(String(gid))) return null;
  const k = await crypto.subtle.importKey('raw', te.encode(String(env.SQUAD_SEED)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(new Uint8Array(await crypto.subtle.sign('HMAC', k, te.encode('jamkeon-squad-v1:' + gid))));
}
async function keysFor(env, ids) { const o = {}; for (const g of ids) { const k = await squadKey(env, g); if (k) o[g] = k; } return o; }
// 공대 목록 (이름 · id) — 주인 브라우저가 공격대 데이터를 읽을 때 맞춰 둠
const GROUPS_K = 'squad_groups';
function cleanGroups(a) { const seen = new Set(), out = []; (Array.isArray(a) ? a : []).forEach(g => { const id = g && String(g.id || ''); if (!GID.test(id) || seen.has(id)) return; seen.add(id); out.push({ id, name: String(g.name == null ? '' : g.name).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 30) || id }); }); return out.slice(0, 60); }
const groupsOf = async env => cleanGroups(await getSetting(env, GROUPS_K));

/* ---------- 부대 (장터 함께 팔기) ---------- settings 'fcs' = [{ id, name, members:[사용자 id] }] · 내 집사 = prefs.ret [{ n, w }] */
const FCS_K = 'fcs';
function cleanFcs(a) {
  const seen = new Set(), used = new Set(), out = [];
  (Array.isArray(a) ? a : []).slice(0, 20).forEach(f => {
    const id = f && String(f.id || ''); if (!GID.test(id) || seen.has(id)) return; seen.add(id);
    const name = String(f.name == null ? '' : f.name).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 24) || '우리 부대';
    const members = [...new Set((Array.isArray(f.members) ? f.members : []).map(x => +x).filter(x => Number.isInteger(x) && x > 0 && !used.has(x)))].slice(0, 60);
    members.forEach(x => used.add(x)); // 한 사람은 한 부대에만
    out.push({ id, name, members });
  });
  return out;
}
const fcsOf = async env => cleanFcs(await getSetting(env, FCS_K));
// 우리 부대: 이름이 딱 「우연」인 부대 → 없으면 「우연」이 든 첫 부대
export const homeFc = F => F.find(f => f.name.replace(/[^0-9a-z가-힣]/gi, '') === FC_NAME) || F.find(f => f.name.includes(FC_NAME)) || null;
const inFc = async (env, u) => { if (u.is_owner) return true; const f = homeFc(await fcsOf(env)); return !!f && f.members.includes(u.id); };
/* 잠수함 4척 { subs: [{ n: 이름, rk: 랭크, pt: [부품 4] }], sel: 고른 칸, op: [가 본 지점] } — 모양이 조금이라도 다르면 null (모르는 칸 · 큰 값 · 이상한 글자) */
function cleanFleet(d) {
  const obj = o => o && typeof o === 'object' && !Array.isArray(o);
  const int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
  if (!obj(d) || Object.keys(d).some(k => !['subs', 'sel', 'op'].includes(k))) return null;
  if (d.op !== undefined && (!Array.isArray(d.op) || d.op.length > 300 || !d.op.every(x => int(x, 1, 99999)))) return null; // 가 본 지점 (해금 루트)
  if (!Array.isArray(d.subs) || d.subs.length < 1 || d.subs.length > 4 || !int(d.sel, 0, 3)) return null;
  const subs = [];
  for (const s of d.subs) {
    if (!obj(s) || Object.keys(s).some(k => !['n', 'rk', 'pt'].includes(k))) return null;
    if (typeof s.n !== 'string' || s.n.length > 40) return null;
    const n = s.n.replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '').trim().slice(0, 20);
    if (!int(s.rk, 0, 999) || !Array.isArray(s.pt) || s.pt.length !== 4 || !s.pt.every(x => int(x, 0, 1e6))) return null;
    subs.push({ n, rk: s.rk, pt: s.pt.slice() });
  }
  const o = { subs, sel: d.sel };
  if (d.op && d.op.length) o.op = [...new Set(d.op)].sort((a, b) => a - b);
  return o;
}
const FCSUB_K = id => 'fcsub:' + id;
const cleanItems = a => [...new Set((Array.isArray(a) ? a : []).map(x => +x).filter(x => Number.isInteger(x) && x > 0 && x < 1e8))].slice(0, 300);
function cleanRet(a) {
  const seen = new Set(), out = [];
  (Array.isArray(a) ? a : []).slice(0, 10).forEach(r => {
    const n = String((r && r.n) || '').replace(/[\u0000-\u001f<>"'`\\]/g, '').trim().slice(0, 20), w = String((r && r.w) || '');
    if (n.length < 2 || !SERVERS.includes(w)) return;
    const k = n.toLowerCase() + '@' + w; if (seen.has(k)) return; seen.add(k); out.push({ n, w });
  });
  return out;
}

/* ---------- 시도 횟수 제한 (D1 숫자 칸) ---------- */
async function limited(env, keys, max) {
  for (const [k, m] of keys) {
    const r = await env.DB.prepare('SELECT n, reset_at FROM attempts WHERE k = ?').bind(k).first();
    if (r && r.reset_at > now() && r.n >= (m || max)) return true;
  }
  return false;
}
async function bump(env, k, win) {
  const t = now();
  await env.DB.prepare('INSERT INTO attempts (k, n, reset_at) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN attempts.reset_at <= ? THEN 1 ELSE attempts.n + 1 END, reset_at = CASE WHEN attempts.reset_at <= ? THEN ? ELSE attempts.reset_at END')
    .bind(k, t + win, t, t, t + win).run();
}
const clearHits = (env, k) => env.DB.prepare('DELETE FROM attempts WHERE k = ?').bind(k).run();

/* ---------- 연말 앨범 ----------
 * settings 한 줄씩: 'alb:ix' 연도 목록 · 'alb:<연도>:ev|st|sv|pb|rp|mb' 칸마다 한 덩어리 · 'alb:p:<번호>' 사진 한 장(base64)
 * 전화번호처럼 보이는 글은 어디에도 안 받음 (있으면 통째로 거절) */
const ALB_TAGS = ['행사', '첫 클리어', '새 식구', '잠수함', '집 단장', '기타'];
const ALB_MAX = { st: 4000, sv: 400000, pb: 60000, rp: 600000, ev: 300000, mb: 2000 };
const PHONE = /(?:\+?82[-.\s]?|0)1[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/;
const albY = y => { const n = +y; if (!Number.isInteger(n) || n < 2013 || n > 2100) throw new HttpError(400, 'bad_input', '연도가 이상해요'); return n; };
const albPid = x => typeof x === 'string' && /^[0-9a-f]{20}$/.test(x);
const albBad = m => { throw new HttpError(400, 'bad_input', m || '앨범 내용 모양이 이상해요'); };
const albS = (x, n, ml) => { if (typeof x !== 'string') return ''; const t = x.replace(ml ? /[\u0000-\u0009\u000b-\u001f<>]/g : /[\u0000-\u001f<>]/g, ' ').trim(); if (PHONE.test(t)) throw new HttpError(400, 'phone', '전화번호가 들어 있어요. 빼고 다시 넣어 주세요'); return t.slice(0, n); };
// 멤버 이름표: 띄어쓰기 없는 이름 30명까지 (이름은 여기 코드에 안 적고 DB 에만)
const albMb = a => [...new Set(albA(a, 30).map(x => albS(x, 16).replace(/\s+/g, '')).filter(Boolean))];
// 사진 찍은 때: '2026-03-01' 또는 '2026-03-01 21:07' (아니면 빈 글)
const albT = t => typeof t === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])( ([01]\d|2[0-3]):[0-5]\d)?$/.test(t) ? t : '';
const albA = (a, n) => { if (!Array.isArray(a) || a.length > n) albBad(); return a; };
function albClean(k, v) {
  const o = x => { if (!x || typeof x !== 'object' || Array.isArray(x)) albBad(); return x; };
  if (k === 'st') return albA(v, 4).map(x => { o(x); return { t: albS(x.t, 14), n: albS(String(x.n == null ? '' : x.n), 8), u: albS(x.u, 4), d: albS(x.d, 40) }; });
  if (k === 'pb') return albA(v, 300).map(x => { o(x); if (!albPid(x.p)) albBad(); return { p: x.p, c: albS(x.c, 40), t: albT(x.t) }; });
  if (k === 'mb') return albMb(v);
  if (k === 'rp') return albA(v, 100).map(x => { o(x); return { to: albS(x.to, 20), m: albA(x.m, 120).map(t => albS(t, 1500, true)).filter(Boolean) }; }).filter(x => x.to && x.m.length);
  if (k === 'sv') { o(v); return {
    n: Number.isInteger(v.n) && v.n >= 0 && v.n < 1000 ? v.n : 0,
    aw: albA(v.aw || [], 60).map(x => { o(x); return { q: albS(x.q, 80), h: x.h ? 1 : 0, r: albA(x.r || [], 12).map(e => { o(e); return { w: albS(e.w, 24), v: Number.isInteger(e.v) ? Math.max(0, Math.min(999, e.v)) : 0, c: albA(e.c || [], 60).map(t => albS(t, 400, true)).filter(Boolean) }; }).filter(e => e.w) }; }).filter(x => x.q),
    lk: albA(v.lk || [], 40).map(x => { o(x); return { q: albS(x.q, 120), h: x.h ? 1 : 0, a: albA(x.a || [], 120).map(t => albS(t, 1500, true)).filter(Boolean) }; }).filter(x => x.q) }; }
  return albBad();
}
// 사진 카드 크기 [너비, 사진 높이] — 벽 너비를 1000 으로 봤을 때
const albZ = z => Array.isArray(z) && z.length === 2 && z.every(Number.isInteger) && z[0] >= 140 && z[0] <= 1000 && z[1] >= 90 && z[1] <= 800 ? z : null;
// 사진마다 [너비, 높이, 가로 위치, 세로 위치, 확대] — 너비·높이 0 은 카드가 정함 · 붙어 있는 사진 것만 남김
const albF = (f, p) => { if (!f || typeof f !== 'object' || Array.isArray(f)) return null; const n = (v, a, b) => typeof v === 'number' && v >= a && v <= b, o = {};
  for (const id of p || []) { const x = f[id]; if (x === undefined) continue; if (!Array.isArray(x) || x.length !== 5 || !x.every(v => typeof v === 'number') || !((x[0] === 0 && x[1] === 0) || (n(x[0], 60, 1000) && n(x[1], 60, 900))) || !n(x[2], 0, 100) || !n(x[3], 0, 100) || !n(x[4], 100, 400)) albBad('사진 크기가 이상해요'); o[id] = [Math.round(x[0]), Math.round(x[1]), Math.round(x[2] * 10) / 10, Math.round(x[3] * 10) / 10, Math.round(x[4])]; }
  return Object.keys(o).length ? o : null; };
function albEv(e, nick) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) albBad();
  if (typeof e.d !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(e.d) || isNaN(Date.parse(e.d))) albBad('날짜를 골라 주세요');
  const t = albS(e.t, 24); if (!t) albBad('제목을 적어 주세요');
  const p = albA(e.p || [], 3); if (!p.every(albPid)) albBad('사진이 이상해요');
  return { id: albPid(e.id) ? e.id : '', d: e.d, t, x: albS(e.x, 60), k: ALB_TAGS.includes(e.k) ? e.k : '기타', n: albS(e.n, 12), p: [...new Set(p)], pt: Object.fromEntries([...new Set(p)].map(x => [x, albT(e.pt && e.pt[x])]).filter(x => x[1])), s: e.s ? 1 : 0, m: albMb(e.m || []), by: nick }; // s = 소소한 일상 · m = 함께한 멤버
}
// 숨긴 문항(h)은 넣는 사람에게만 보냄
const albShow = (v, all) => !v || all ? v : { n: v.n, aw: (v.aw || []).filter(x => !x.h), lk: (v.lk || []).filter(x => !x.h) };
const albGet = async (env, y, k) => await getSetting(env, `alb:${y}:${k}`);
async function albPut(env, y, k, v) {
  if (JSON.stringify(v).length > ALB_MAX[k]) throw new HttpError(413, 'too_big', '내용이 너무 많아요');
  await putSetting(env, `alb:${y}:${k}`, v);
  const ix = await getSetting(env, 'alb:ix'), L = Array.isArray(ix) ? ix : [];
  if (!L.includes(y)) await putSetting(env, 'alb:ix', [...L, y].sort((a, b) => b - a));
}
// 이 해 어디에도 안 쓰는 사진은 지움 (행사를 지우거나 사진을 뺐을 때)
async function albSweep(env, ids, y) {
  if (!ids.length) return;
  const ev = await albGet(env, y, 'ev') || [], pb = await albGet(env, y, 'pb') || [], used = new Set([...ev.flatMap(e => e.p || []), ...pb.map(x => x.p)]);
  for (const id of ids) if (albPid(id) && !used.has(id)) await env.DB.prepare('DELETE FROM settings WHERE k = ?').bind('alb:p:' + id).run();
}
async function albAuth(env, req, k, need) {
  const u = await auth(env, req), P = await permsOf(env, u);
  if (k ? (need === 'w' ? P[k] !== 'w' : P[k] === 'h') : (P['album.ev'] !== 'w' && P['album.edit'] !== 'w')) throw new HttpError(403, 'forbidden', '권한이 없어요');
  return { u, P };
}

/* ---------- 사람 ---------- */
const nickKey = (nick, server) => String(nick).normalize('NFC').toLowerCase() + '@' + server;
function cleanNick(n) {
  const s = String(n == null ? '' : n).normalize('NFC').trim().replace(/\s+/g, ' ');
  if (s.length < 2 || s.length > 20) throw bad('nick', '닉네임은 2~20자로 써 주세요');
  // 게임 이름에 들어가는 ' (예: 아포스트로피가 들어간 종족 이름)는 허용 — 화면에는 늘 esc() 로 찍음
  if (/[\u0000-\u001f<>"`\\]/.test(s)) throw bad('nick', '닉네임에 쓸 수 없는 글자가 있어요');
  return s;
}
// 공대 안 이름: 전투 기록 속 캐릭터 이름 (계정 닉네임과 다를 때 주인이 이어 줌 · 비우면 닉네임으로 판정). 게임 이름에 들어가는 ' 는 허용
function cleanRaidName(n) {
  const s = String(n == null ? '' : n).normalize('NFC').trim().replace(/\s+/g, ' ');
  if (s.length > 30) throw bad('raid_name', '공대 안 이름은 30자까지 쓸 수 있어요');
  if (/[\u0000-\u001f<>"`\\]/.test(s)) throw bad('raid_name', '공대 안 이름에 쓸 수 없는 글자가 있어요');
  return s;
}
function cleanServer(s) { if (!SERVERS.includes(s)) throw bad('server', '서버를 골라 주세요'); return s; }
function cleanPw(p) { const s = String(p == null ? '' : p); if (s.length < 8 || s.length > 72) throw bad('password', '비밀번호는 8~72자로 정해 주세요'); return s; }
const userById = (env, id) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
function pub(u) {
  return { id: u.id, nick: u.nick, server: u.server, role: ROLES.includes(u.role) ? u.role : 'guard', squads: squadsOf(u), raid_name: typeof u.raid_name === 'string' ? u.raid_name : '', status: u.status, owner: !!u.is_owner, memo: u.memo || '',
    created_at: u.created_at, last_login: u.last_login, must_change: !!u.must_change, overrides: Object.keys(cleanOverrides(parseJ(u.overrides, {}))).length };
}
const iterOf = env => { const n = parseInt(env.PBKDF2_ITER, 10); return n >= 10000 && n <= MAX_ITER ? n : DEFAULT_ITER; };

async function auth(env, req, allowPending) {
  const h = req.headers.get('Authorization') || '', t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const p = await readToken(env, t); if (!p) throw new HttpError(401, 'login', '다시 로그인해 주세요');
  const u = await userById(env, p.u);
  if (!u || (u.token_ver || 0) !== p.v) throw new HttpError(401, 'login', '다시 로그인해 주세요');
  if (u.status === 'suspended') throw new HttpError(403, 'suspended', '정지된 계정이에요. 운영진에게 문의 부탁드립니다.');
  if (u.status === 'pending' && !allowPending) throw new HttpError(403, 'pending', '아직 수락 대기 중이에요');
  if (u.status !== 'active' && u.status !== 'pending') throw new HttpError(401, 'login', '다시 로그인해 주세요');
  return u;
}
async function adminOf(env, req, write) {
  const u = await auth(env, req), P = await permsOf(env, u);
  if (!u.is_owner && (P['admin.users'] === 'h' || (write && P['admin.users'] !== 'w'))) throw new HttpError(403, 'forbidden', '권한이 없어요');
  return u;
}
// 주인 계정은 주인만 건드림 · 자기 자신은 정지 · 역할 변경 못 함
function guard(me, target, self) {
  if (!target) throw new HttpError(404, 'nouser', '그런 사람이 없어요');
  if (target.is_owner && !me.is_owner) throw new HttpError(403, 'forbidden', '주인 계정은 주인만 바꿀 수 있어요');
  if (self && target.id === me.id) throw bad('self', '내 계정에는 할 수 없어요');
}

// 알고 있는 공대만 (공대 목록이 아직 없으면 id 모양만 확인)
async function knownSquads(env, m) { const sq = cleanSquads(m), G = await groupsOf(env); if (G.length) Object.keys(sq).forEach(g => { if (!G.some(x => x.id === g)) delete sq[g]; }); return sq; }

/* ---------- 요청 처리 ---------- */
function allowedOrigin(env, o) {
  if (!o) return null;
  if (SITES.includes(o)) return o;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(o)) return o;
  const extra = String(env.EXTRA_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return extra.includes(o) ? o : null;
}
function cors(env, req) {
  const o = allowedOrigin(env, req.headers.get('Origin'));
  const h = { 'Vary': 'Origin' };
  if (o) Object.assign(h, { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400' });
  return h;
}
const json = (data, status, h) => new Response(JSON.stringify(data), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }, h || {}) });
async function body(req) { try { const j = await req.json(); return j && typeof j === 'object' ? j : {}; } catch (e) { return {}; } }
const ipOf = req => req.headers.get('CF-Connecting-IP') || 'local';

const routes = {
  /* 가입 신청 */
  'POST /api/signup': async (env, req) => {
    const j = await body(req), ip = ipOf(req);
    // 글자·비번 같은 입력 실수는 횟수에 안 셈 (고쳐서 다시 내면 되니까) — 통과한 신청만 시간당 5번
    const nick = cleanNick(j.nick), server = cleanServer(j.server), pw = cleanPw(j.password);
    if (await limited(env, [['su:' + ip, 5]])) throw new HttpError(429, 'slow', '신청이 너무 많아요. 한 시간 뒤에 다시 해 주세요');
    await bump(env, 'su:' + ip, 3600);
    const memo = String(j.memo == null ? '' : j.memo).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 60);
    let owner = false;
    if (j.setup_code != null && String(j.setup_code) !== '') {
      if (!env.OWNER_SETUP_CODE || !eqStr(String(j.setup_code), String(env.OWNER_SETUP_CODE))) throw bad('code', '운영자 코드가 맞지 않아요');
      owner = true;
    }
    const k = nickKey(nick, server);
    if (await env.DB.prepare('SELECT id FROM users WHERE nick_key = ?').bind(k).first()) throw new HttpError(409, 'taken', '이미 신청했거나 가입한 닉네임이에요');
    const h = await hashPw(pw, iterOf(env));
    const r = await env.DB.prepare("INSERT INTO users (nick, server, nick_key, pw_hash, pw_salt, pw_iter, role, status, is_owner, memo, created_at, prefs, overrides, squads, token_ver, must_change) VALUES (?, ?, ?, ?, ?, ?, 'guard', ?, ?, ?, ?, '{}', '{}', '{}', 0, 0) RETURNING *")
      .bind(nick, server, k, h.hash, h.salt, h.iter, owner ? 'active' : 'pending', owner ? 1 : 0, memo, now()).first();
    return { token: await makeToken(env, r), status: r.status, user: pub(r) };
  },
  /* 로그인 */
  'POST /api/login': async (env, req) => {
    const j = await body(req), ip = ipOf(req);
    const nick = String(j.nick || '').normalize('NFC').trim().replace(/\s+/g, ' '), server = String(j.server || ''), k = nickKey(nick, server);
    if (await limited(env, [['ip:' + ip, 20], ['nk:' + k, 8]])) throw new HttpError(429, 'slow', '로그인 시도가 너무 많아요. 15분 뒤에 다시 해 주세요');
    const u = await env.DB.prepare('SELECT * FROM users WHERE nick_key = ?').bind(k).first();
    const pw = String(j.password || '').slice(0, 200);
    const ok = u ? await checkPw(pw, u) : (await pbkdf2(pw, new Uint8Array(16), iterOf(env)), false); // 없는 이름도 같은 시간
    if (!ok) { await bump(env, 'ip:' + ip, 900); await bump(env, 'nk:' + k, 900); throw new HttpError(401, 'wrong', '닉네임 · 서버 · 비밀번호를 다시 확인해 주세요'); }
    if (u.status === 'suspended') throw new HttpError(403, 'suspended', '정지된 계정이에요. 운영진에게 문의 부탁드립니다.');
    await clearHits(env, 'nk:' + k);
    await env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(now(), u.id).run();
    return { token: await makeToken(env, u), status: u.status, user: pub(u) };
  },
  /* 나 (권한 표 · 기록 범위 · 내 공대 · 내 공대 열쇠) */
  'GET /api/me': async (env, req) => {
    const u = await auth(env, req, true);
    if (u.status === 'pending') return { status: 'pending', user: pub(u) };
    const P = await permsOf(env, u), SC = await scopes(env), G = await groupsOf(env), sq = squadsOf(u);
    const squad = P['review.squad'] !== 'h';
    const out = { status: 'active', user: pub(u), perms: P, scopes: SC, squads: u.is_owner ? {} : sq, squad, prefs: slimPrefs(parseJ(u.prefs, {})), seed_ok: seedOk(env) };
    if (u.is_owner) {
      // 주인: 모든 공대 열쇠 + 예전 공용 열쇠(옮기기 · 옮기기 전 읽기용)
      out.groups = G; out.squad_keys = await keysFor(env, G.map(g => g.id));
      if (env.SQUAD_KEY) out.legacy_key = String(env.SQUAD_KEY).trim();
    } else {
      // 나머지: 내가 속한 공대만 (공격대를 숨긴 사람은 열쇠도 없음)
      const mine = Object.keys(sq);
      out.groups = G.filter(g => mine.includes(g.id)).concat(mine.filter(id => !G.some(g => g.id === id)).map(id => ({ id, name: id })));
      out.squad_keys = squad ? await keysFor(env, mine) : {};
    }
    const t = now(); if (!u.last_login || t - u.last_login > 3600) await env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(t, u.id).run();
    return out;
  },
  /* 비밀번호 바꾸기 */
  'POST /api/password': async (env, req) => {
    const u = await auth(env, req, true), j = await body(req);
    if (!await checkPw(String(j.old || ''), u)) throw bad('wrong', '지금 비밀번호가 맞지 않아요');
    const h = await hashPw(cleanPw(j.password), iterOf(env));
    const r = await env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change = 0, token_ver = token_ver + 1 WHERE id = ? RETURNING *').bind(h.hash, h.salt, h.iter, u.id).first();
    return { token: await makeToken(env, r) };
  },
  /* 장터 직업 레벨 */
  'GET /api/prefs': async (env, req) => ({ prefs: slimPrefs(parseJ((await auth(env, req)).prefs, {})) }),
  'PUT /api/prefs': async (env, req) => {
    const u = await auth(env, req), j = await body(req), p = parseJ(u.prefs, {});
    if (j.levels && typeof j.levels === 'object') {
      const lv = Object.assign({}, p.levels || {});
      JOBS.forEach(n => { const v = parseInt(j.levels[n], 10); if (v >= 1 && v <= 100) lv[n] = v; });
      p.levels = lv;
    }
    if (j.asked) p.asked = true;
    await putPrefs(env, u, p);
    return { prefs: slimPrefs(p) };
  },
  /* 업적 체크 (본인 것만 · 권한 ach.sync = 쓰기) — d: 한 업적 번호(36진수, 쉼표) · f: 별표 · t: 저장한 때 */
  'GET /api/ach': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['ach.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { d: p.ach || '', f: p.achf || '', t: p.acht || 0 };
  },
  /* 도감 체크 (본인 것만 · 권한 gath.sync = 쓰기) — c: 잡은 물고기 · l: 채집함(광부·원예) 줄 · s: 탐험수첩 본 곳 · 36진수 쉼표 · h: 토벌수첩 (book.sync) · t: 저장한 때 */
  'GET /api/gath': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u), G = P['gath.sync'] === 'w', B = P['book.sync'] === 'w';
    if (!G && !B) throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { c: G ? p.gc || '' : undefined, l: G ? p.gl || '' : undefined, s: B ? p.gs || '' : undefined, h: B ? p.gh || '' : undefined, t: p.gt || 0 };
  },
  'PUT /api/gath': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    const G = P['gath.sync'] === 'w', B = P['book.sync'] === 'w';
    if (!G && !B) throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), ok = (x, n) => typeof x === 'string' && x.length <= n && /^[0-9a-z,]*$/.test(x);
    if (!ok(j.c || '', 60000) || !ok(j.l || '', 60000) || !ok(j.s || '', 8000)) throw new HttpError(400, 'bad_input', '도감 기록 모양이 이상해요');
    // h: 토벌수첩 체크 = '칸:마리 수' 36진수 쉼표 (칸 = 권 순번 × 256 + 칸 번호 × 4 + 대상 순번 · 마리 수 1~99)
    const hOk = x => x === undefined || (typeof x === 'string' && x.length <= 12000 && (x === '' || x.split(',').every(t => /^[0-9a-z]{1,3}:[0-9a-z]{1,2}$/.test(t) && parseInt(t.split(':')[0], 36) < 4096 && parseInt(t.split(':')[1], 36) >= 1 && parseInt(t.split(':')[1], 36) <= 99)));
    if (!hOk(j.h)) throw new HttpError(400, 'bad_input', '토벌수첩 기록 모양이 이상해요');
    if (G) { p.gc = j.c || ''; p.gl = j.l || ''; } if (B && j.s !== undefined) p.gs = j.s; if (B && j.h !== undefined) p.gh = j.h; p.gt = Date.now();
    await putPrefs(env, u, p);
    return { t: p.gt };
  },
  /* 매크로 책 (본인 것만 · 권한 book.sync = 쓰기) — prefs.mb = [{ 칸 0~99: 칸 }, { … }] (캐릭터 · 공용) · prefs.mbt = 저장한 때
   *   칸 = { t 이름, i 그림 번호, k 틀, j 직업, n 몇 번째, m 몇 개, l 'en'?, v 고른 값? , c 제작? { t, r, n, i, me: [레벨, 작업, 가공, CP], sq: [기술 열쇠] } }
   *   s = 고치기 전에 알고 있던 저장한 때 — 그 사이 다른 기기가 저장했으면 안 덮고 지금 것을 돌려줌({ x: 1 }) → 화면이 합쳐서 다시 보냄 */
  'GET /api/macro': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['book.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {}); return { b: p.mb || [{}, {}], t: p.mbt || 0 };
  },
  'PUT /api/macro': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['book.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, str = (x, n) => typeof x === 'string' && x.length <= n;
    const val = x => x === null || str(x, 120) || int(x, 0, 1e7) || (Array.isArray(x) && x.length <= 60 && x.every(y => str(y, 40) || int(y, 0, 1e7)));
    const craft = c => c && typeof c === 'object' && Object.keys(c).every(k => ['t', 'r', 'n', 'i', 'me', 'sq'].includes(k)) && int(c.t, 0, 7) && int(c.r, 0, 1e6) && str(c.n, 60) && int(c.i, 0, 1e6) && Array.isArray(c.me) && c.me.length === 4 && c.me.every(y => int(y, 1, 9999)) && Array.isArray(c.sq) && c.sq.length >= 1 && c.sq.length <= 60 && c.sq.every(y => typeof y === 'string' && /^[a-z0-9]{2,4}$/.test(y));
    const cell = c => c && typeof c === 'object' && Object.keys(c).every(k => ['t', 'i', 'k', 'j', 'n', 'm', 'l', 'v', 'c'].includes(k)) && str(c.t, 40) && int(c.i, 0, 1e6) && typeof c.k === 'string' && /^[a-z]{2,10}$/.test(c.k) && typeof c.j === 'string' && /^[A-Z]{3}$/.test(c.j) && int(c.n, 0, 9) && int(c.m, 1, 10) && (c.l === undefined || c.l === 'en')
      && (c.c === undefined ? c.v && typeof c.v === 'object' && !Array.isArray(c.v) && Object.keys(c.v).length <= 12 && Object.entries(c.v).every(([k, x]) => /^[a-z0-9]{1,4}$/.test(k) && val(x)) : c.v === undefined && craft(c.c));
    const ok = Array.isArray(j.b) && j.b.length === 2 && j.b.every(b => b && typeof b === 'object' && !Array.isArray(b) && Object.entries(b).every(([k, c]) => /^\d{1,2}$/.test(k) && cell(c)));
    if (!ok || JSON.stringify(j.b).length > 150000) throw new HttpError(400, 'bad_input', '매크로 모양이 이상해요');
    if ((j.s || 0) !== (p.mbt || 0)) return { x: 1, b: p.mb || [{}, {}], t: p.mbt || 0 };
    p.mb = j.b; p.mbt = Math.max(Date.now(), (p.mbt || 0) + 1); await putPrefs(env, u, p); return { t: p.mbt };
  },
  /* 제작 도우미 리스트 (본인 것만 · 권한 gath.craftsync = 쓰기) — prefs.cl = { l: [리스트], d: { 지운 리스트: 지운 때 } } · prefs.clt = 저장한 때
   *   리스트 = { i 열쇠, n 이름, u 고친 때, p 고른 방법 묶음, it [[물건, 개수]], w { 재료: 방법 }, hv { 재료: 가진 수 }, ck { 재료: 1 } }
   *   s = 고치기 전에 알고 있던 저장한 때 — 그 사이 다른 기기가 저장했으면 안 덮고 지금 것을 돌려줌({ x: 1 }) → 화면이 리스트마다 합쳐서 다시 보냄 */
  'GET /api/craftlist': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['gath.craftsync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {}), c = p.cl || {}; return { l: c.l || [], d: c.d || {}, t: p.clt || 0 };
  },
  'PUT /api/craftlist': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['gath.craftsync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, obj = x => x && typeof x === 'object' && !Array.isArray(x);
    const id = x => typeof x === 'string' && /^[a-z0-9]{4,12}$/.test(x), map = (o, v) => obj(o) && Object.keys(o).length <= 600 && Object.entries(o).every(([k, x]) => /^\d{1,7}$/.test(k) && v(x));
    const list = l => obj(l) && Object.keys(l).every(k => ['i', 'n', 'u', 'p', 'it', 'w', 'hv', 'ck'].includes(k)) && id(l.i) && typeof l.n === 'string' && l.n.length >= 1 && l.n.length <= 20 && int(l.u, 1, 1e14) && ['save', 'mix', 'fast'].includes(l.p)
      && Array.isArray(l.it) && l.it.length <= 60 && l.it.every(x => Array.isArray(x) && x.length === 2 && int(x[0], 1, 1e7) && int(x[1], 1, 9999)) && map(l.w, x => ['shop', 'mkt', 'get', 'craft'].includes(x)) && map(l.hv, x => int(x, 1, 9999)) && map(l.ck, x => x === 1);
    const ok = Array.isArray(j.l) && j.l.length <= 20 && j.l.every(list) && new Set(j.l.map(l => l.i)).size === j.l.length && obj(j.d) && Object.keys(j.d).length <= 40 && Object.entries(j.d).every(([k, x]) => id(k) && int(x, 1, 1e14));
    if (!ok || JSON.stringify([j.l, j.d]).length > 120000) throw new HttpError(400, 'bad_input', '제작 리스트 모양이 이상해요');
    if ((j.s || 0) !== (p.clt || 0)) { const c = p.cl || {}; return { x: 1, l: c.l || [], d: c.d || {}, t: p.clt || 0 }; }
    p.cl = { l: j.l, d: j.d }; p.clt = Math.max(Date.now(), (p.clt || 0) + 1); await putPrefs(env, u, p); return { t: p.clt };
  },
  /* 초코보 염색 (본인 것만 · 권한 etc.sync = 쓰기) — prefs.dy = { c 지금 색, t 바꿀 색, go 먹이는 중 0|1, n 먹인 개수, at 첫 과일 먹인 때, u 고친 때 } · prefs.dyt = 저장한 때
   *   s = 고치기 전에 알고 있던 저장한 때 — 그 사이 다른 기기가 저장했으면 안 덮고 지금 것을 돌려줌({ x: 1 }) → 화면이 나중에 고친 쪽을 남김 */
  'GET /api/dye': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['etc.sync'] !== 'w' || P['etc.dye'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {}); return { d: p.dy || null, t: p.dyt || 0 };
  },
  'PUT /api/dye': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['etc.sync'] !== 'w' || P['etc.dye'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), d = j.d, int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, K = ['c', 't', 'go', 'n', 'at', 'u'];
    if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).length !== K.length || !K.every(k => Object.hasOwn(d, k)) || !int(d.c, 1, 200) || !int(d.t, 1, 200) || !int(d.go, 0, 1) || !int(d.n, 0, 500) || !int(d.at, 0, 1e14) || !int(d.u, 0, 1e14)) throw new HttpError(400, 'bad_input', '염색 기록 모양이 이상해요');
    if ((j.s || 0) !== (p.dyt || 0)) return { x: 1, d: p.dy || null, t: p.dyt || 0 };
    p.dy = d; p.dyt = Math.max(Date.now(), (p.dyt || 0) + 1); await putPrefs(env, u, p); return { t: p.dyt };
  },
  /* 내 상용구 (본인 것만 · 권한 etc.sync = 쓰기) — prefs.ph = { l: ['Action16158', 'c611', …] 300개까지, u 고친 때 } · prefs.pht = 저장한 때 · s 는 초코보 염색과 같은 약속 */
  'GET /api/phr': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['etc.sync'] !== 'w' || P['etc.phr'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {}); return { d: p.ph || null, t: p.pht || 0 };
  },
  'PUT /api/phr': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['etc.sync'] !== 'w' || P['etc.phr'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), d = j.d;
    if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).some(k => !['l', 'u'].includes(k)) || !Array.isArray(d.l) || d.l.length > 300 || !d.l.every(x => typeof x === 'string' && /^[A-Za-z]{1,20}\d{1,7}$/.test(x)) || new Set(d.l).size !== d.l.length || !Number.isInteger(d.u) || d.u < 0 || d.u > 1e14) throw new HttpError(400, 'bad_input', '상용구 기록 모양이 이상해요');
    if ((j.s || 0) !== (p.pht || 0)) return { x: 1, d: p.ph || null, t: p.pht || 0 };
    p.ph = { l: d.l, u: d.u }; p.pht = Math.max(Date.now(), (p.pht || 0) + 1); await putPrefs(env, u, p); return { t: p.pht };
  },
  /* 메인퀘스트 (본인 것만 · 권한 quest.sync = 쓰기) — prefs.ms = { c 시작 도시 0~3, q 마지막으로 마친 퀘스트 번호(0 = 아직), h 스포일러 가리기 0|1, u 고친 때 } · prefs.mst = 저장한 때 · s 는 초코보 염색과 같은 약속 */
  'GET /api/msq': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['quest.sync'] !== 'w' || P['quest.msq'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {}); return { d: p.ms || null, t: p.mst || 0 };
  },
  'PUT /api/msq': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['quest.sync'] !== 'w' || P['quest.msq'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), d = j.d, int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, K = ['c', 'q', 'h', 'u'];
    if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).length !== K.length || !K.every(k => Object.hasOwn(d, k)) || !int(d.c, 0, 3) || !(d.q === 0 || int(d.q, 65536, 99999)) || !int(d.h, 0, 1) || !int(d.u, 0, 1e14)) throw new HttpError(400, 'bad_input', '메인퀘스트 기록 모양이 이상해요');
    if ((j.s || 0) !== (p.mst || 0)) return { x: 1, d: p.ms || null, t: p.mst || 0 };
    p.ms = d; p.mst = Math.max(Date.now(), (p.mst || 0) + 1); await putPrefs(env, u, p); return { t: p.mst };
  },
  /* 수첩 체크 (본인 것만 · 권한 book.sync = 쓰기) — prefs.bk = { 묶음: '번호,번호…' (36진수 · 작은 것부터) } · prefs.bkt = 저장한 때
   *   묶음: cr 만든 레시피 · cs 길안내에서 뺀 재료 · cb 사기로 한 중간 재료 / cm 탈것 · cc 꼬마 친구 · co 오케스트리온 · cg 탈것 「내 목표」 · cf 꼬마 친구 「내 목표」(둘 다 수집 도감을 볼 수 있어야 함) / cd 카드 / tr 우호부족 단계(부족 번호 × 16 + 단계)
   *   보내는 것은 바뀐 번호만 { a: { 묶음: 켠 것 }, r: { 묶음: 끈 것 } } — 다른 기기에서 켠 것을 덮지 않음 · 돌려주는 것은 합친 전체 */
  'GET /api/book': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['book.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {}); return { b: p.bk || {}, t: p.bkt || 0, k: Object.keys(BOOK_MAX) }; // k = 이 서버가 받는 묶음 (화면이 새 묶음을 보내도 되는지 봄)
  },
  'PUT /api/book': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['book.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), MAX = BOOK_MAX, B = Object.assign({}, p.bk);
    const bad = () => { throw new HttpError(400, 'bad_input', '수첩 기록 모양이 이상해요'); };
    for (const side of ['a', 'r']) {
      const o = j[side]; if (o === undefined) continue; if (!o || typeof o !== 'object' || Array.isArray(o)) bad();
      for (const [k, v] of Object.entries(o)) if (!Object.hasOwn(MAX, k) || typeof v !== 'string' || v.length > 60000 || !/^[0-9a-z]{1,5}(,[0-9a-z]{1,5})*$/.test(v)) bad();
    }
    if (['a', 'r'].some(z => j[z] && (j[z].cg || j[z].cf)) && P['book.coll'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    for (const k of Object.keys(MAX)) {
      const a = j.a && j.a[k], r = j.r && j.r[k]; if (!a && !r) continue;
      const s = new Set(B[k] ? B[k].split(',') : []); if (a) a.split(',').forEach(x => s.add(x)); if (r) r.split(',').forEach(x => s.delete(x));
      if (s.size > MAX[k]) bad();
      B[k] = [...s].map(x => parseInt(x, 36)).sort((x, y) => x - y).map(x => x.toString(36)).join(','); if (!B[k]) delete B[k];
    }
    p.bk = B; p.bkt = Date.now(); await putPrefs(env, u, p); return { b: B, t: p.bkt };
  },
  'PUT /api/ach': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['ach.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), ok = (x, n) => typeof x === 'string' && x.length <= n && /^[0-9a-z,]*$/.test(x);
    if (!ok(j.d, 40000) || !ok(j.f || '', 8000)) throw new HttpError(400, 'bad_input', '업적 기록 모양이 이상해요');
    p.ach = j.d; p.achf = j.f || ''; p.acht = Date.now();
    await putPrefs(env, u, p);
    return { t: p.acht };
  },
  /* 숙제 (본인 것만 · 권한 hw.sync = 쓰기) — p: 고른 숙제 id 쉼표 · d: 'id:분:횟수' 쉼표 (분 = 2020년부터 지난 분, 36진수 · 횟수 36진수) · t: 저장한 때 */
  'GET /api/hw': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['hw.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { p: p.hp == null ? null : p.hp, d: p.hd || '', c: Array.isArray(p.hc) ? p.hc : [], o: p.ho || '', t: p.ht || 0 };
  },
  'PUT /api/hw': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['hw.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {});
    const pOk = typeof j.p === 'string' && j.p.length <= 3000 && (j.p === '' || j.p.split(',').every(t => /^[a-z0-9_]{1,24}$/.test(t)));
    const dOk = typeof j.d === 'string' && j.d.length <= 6000 && (j.d === '' || j.d.split(',').every(t => /^[a-z0-9_]{1,24}:[0-9a-z]{1,6}:[0-9a-z]{1,2}$/.test(t)));
    // c: 내가 넣은 숙제 [[id, 종류(d 일일 · w 주간 · t 타이머 · o 1회용), 이름, 아이콘 키?, 마감?]] · 없으면 예전 것 그대로
    //   아이콘 키: 짧은 영숫자만(12자까지 · 빈 글자 = 안 고름) · 마감: 2020년부터 지난 분(정수)
    const cOk = j.c === undefined || (Array.isArray(j.c) && j.c.length <= 40 && j.c.every(x => Array.isArray(x) && x.length >= 3 && x.length <= 5 && typeof x[0] === 'string' && /^u_[a-z0-9]{1,10}$/.test(x[0]) && ['d', 'w', 't', 'o'].includes(x[1]) && typeof x[2] === 'string' && x[2].trim().length >= 1 && x[2].length <= 30 && !/[<>]/.test(x[2])
      && (x[3] === undefined || (typeof x[3] === 'string' && /^[a-z0-9]{0,12}$/.test(x[3]))) && (x[4] === undefined || (Number.isInteger(x[4]) && x[4] > 0 && x[4] < 1e8))));
    // o: 패션체크 「가짐」 체크한 아이템 번호 쉼표 (없으면 예전 것 그대로)
    const oOk = j.o === undefined || (typeof j.o === 'string' && j.o.length <= 3200 && (j.o === '' || (j.o.split(',').length <= 400 && j.o.split(',').every(t => /^[0-9]{1,7}$/.test(t)))));
    if (!pOk || !dOk || !cOk || !oOk) throw new HttpError(400, 'bad_input', '숙제 기록 모양이 이상해요');
    p.hp = j.p; p.hd = j.d; if (j.c !== undefined) p.hc = j.c.map(x => { const r = [x[0], x[1], x[2].trim()]; if (x[3] || x[4]) r.push(x[3] || ''); if (x[4]) r.push(x[4]); return r; }); if (j.o !== undefined) p.ho = j.o; p.ht = Date.now();
    await putPrefs(env, u, p);
    return { t: p.ht };
  },
  /* 연말 앨범 — 한 해를 한 번에 읽기 (못 보는 칸은 서버에서 뺌) · 사진은 번호만 (한 장씩 따로 받음) */
  'GET /api/album': async (env, req, url) => {
    const { P } = await albAuth(env, req, 'album.view'), y = albY(url.searchParams.get('y')), ix = await getSetting(env, 'alb:ix');
    const see = k => P['album.' + k] !== 'h' || P['album.edit'] === 'w';
    return { y, years: Array.isArray(ix) ? ix : [], ev: await albGet(env, y, 'ev') || [], st: await albGet(env, y, 'st') || [], pb: await albGet(env, y, 'pb') || [], mb: await albGet(env, y, 'mb') || await getSetting(env, 'alb:mb') || [],
      sv: see('sv') ? albShow(await albGet(env, y, 'sv'), P['album.edit'] === 'w') : null, rp: see('rp') ? await albGet(env, y, 'rp') : null, zo: 2, // zo = 사진 크기 저장할 수 있음 (2 = 사진마다)
      can: { ev: P['album.ev'] === 'w' ? 1 : 0, edit: P['album.edit'] === 'w' ? 1 : 0, sv: see('sv') ? 1 : 0, rp: see('rp') ? 1 : 0 } };
  },
  'PUT /api/album': async (env, req) => {
    await albAuth(env, req, 'album.edit', 'w');
    const j = await body(req), y = albY(j.y); if (!['st', 'sv', 'pb', 'rp', 'mb'].includes(j.k)) albBad();
    const v = albClean(j.k, j.v), old = j.k === 'pb' ? (await albGet(env, y, 'pb') || []).map(x => x.p) : [];
    await albPut(env, y, j.k, v); if (j.k === 'mb') await putSetting(env, 'alb:mb', v); // 다음 해는 이 명단으로 시작
    if (j.k === 'pb') { const now2 = new Set(v.map(x => x.p)); await albSweep(env, old.filter(x => !now2.has(x)), y); }
    return { v };
  },
  // 행사 한 줄 넣기 · 고치기 (id 가 있으면 고치기 · 해가 바뀌면 그 해로 옮김)
  'POST /api/album/ev': async (env, req) => {
    const { u } = await albAuth(env, req, 'album.ev', 'w'), j = await body(req), e = albEv(j.e, u.nick), y = +e.d.slice(0, 4); albY(y);
    const from = j.y === undefined ? y : albY(j.y); let gone = [];
    if (e.id) { const L0 = await albGet(env, from, 'ev') || [], o = L0.find(x => x.id === e.id); if (!o) throw new HttpError(404, 'gone', '이미 지워진 행사예요'); e.by = o.by || u.nick; if (albZ(o.z)) e.z = o.z; { const f = albF(o.f, e.p); if (f) e.f = f; } gone = (o.p || []).filter(x => !e.p.includes(x)); if (from !== y) await albPut(env, from, 'ev', L0.filter(x => x.id !== e.id)); }
    else e.id = Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(16).padStart(2, '0')).join('');
    const L = (await albGet(env, y, 'ev') || []).filter(x => x.id !== e.id); if (L.length >= 400) throw new HttpError(413, 'too_big', '한 해에 400개까지 적을 수 있어요');
    L.push(e); L.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); await albPut(env, y, 'ev', L);
    if (gone.length) await albSweep(env, gone, from);
    return { y, e, ev: L };
  },
  // 사진마다 크기 · 위치만 바꾸기 (f 가 null 이면 처음대로 · z 는 카드째 바꾸던 예전 방식)
  'POST /api/album/evz': async (env, req) => {
    await albAuth(env, req, 'album.ev', 'w'); const j = await body(req), y = albY(j.y); if (j.f !== undefined ? j.f !== null && (typeof j.f !== 'object' || Array.isArray(j.f)) : j.z !== null && !albZ(j.z)) albBad('크기가 이상해요');
    const L = await albGet(env, y, 'ev') || [], o = L.find(x => x.id === j.id); if (!o) throw new HttpError(404, 'gone', '이미 지워진 행사예요');
    if (j.f !== undefined) { const f = albF(j.f, o.p); if (f) o.f = f; else delete o.f; if (!f || Object.values(f).some(x => x[0])) delete o.z; } else if (j.z) o.z = albZ(j.z); else delete o.z;
    await albPut(env, y, 'ev', L); return { y, ev: L };
  },
  'POST /api/album/evdel': async (env, req) => {
    await albAuth(env, req, 'album.ev', 'w'); const j = await body(req), y = albY(j.y), L = await albGet(env, y, 'ev') || [], o = L.find(x => x.id === j.id);
    if (!o) throw new HttpError(404, 'gone', '이미 지워진 행사예요');
    const N = L.filter(x => x.id !== o.id); await albPut(env, y, 'ev', N); await albSweep(env, o.p || [], y);
    return { ev: N };
  },
  // 사진 한 장 (브라우저가 줄여서 보냄 · webp/jpg · 900KB 까지 · 시간당 200장)
  'POST /api/album/photo': async (env, req) => {
    const { u } = await albAuth(env, req);
    const len = +(req.headers.get('content-length') || 0); if (len > 1300000) throw new HttpError(413, 'too_big', '사진이 너무 커요');
    const j = await body(req), d = j.d;
    if (typeof d !== 'string' || d.length > 1230000 || !(/^UklGR[A-Za-z0-9+/]+={0,2}$/.test(d) || /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(d))) throw new HttpError(400, 'bad_input', '사진 파일이 아니에요');
    const rk = 'albp:' + u.id; if (await limited(env, [[rk, 200]])) throw new HttpError(429, 'slow', '사진을 너무 많이 올렸어요. 잠시 뒤에 다시 해 주세요');
    await bump(env, rk, 3600);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(16).padStart(2, '0')).join('');
    await putSetting(env, 'alb:p:' + id, { d, by: u.id });
    return { id };
  },
  'GET /api/album/photo': async (env, req, url) => {
    await albAuth(env, req, 'album.view'); const id = url.searchParams.get('id'); if (!albPid(id)) albBad();
    const r = await getSetting(env, 'alb:p:' + id); if (!r) throw new HttpError(404, 'gone', '없는 사진이에요');
    return { d: r.d };
  },
  /* 마물 사냥 A·B급 체크 (본인 것만 · 권한 mob.sync = 쓰기) — h: '마물번호:분' 36진수 쉼표 (분 = 2020년부터 지난 분) · t: 저장한 때 */
  'GET /api/mob': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['mob.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { h: p.mh || '', t: p.mht || 0 };
  },
  'PUT /api/mob': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['mob.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {}), h = j && j.h;
    if (typeof h !== 'string' || h.length > 6000 || !(h === '' || h.split(',').every(x => /^[0-9a-z]{1,6}:[0-9a-z]{1,6}$/.test(x)))) throw new HttpError(400, 'bad_input', '마물 체크 기록 모양이 이상해요');
    p.mh = h; p.mht = Date.now();
    await putPrefs(env, u, p);
    return { t: p.mht };
  },
  /* 잠수함 설정 (본인 것만 · 권한 sub.sync = 쓰기) — d: 랭크·경험치·부품·주기·목적 등 작은 JSON · t: 저장한 때 */
  'GET /api/sub': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['sub.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { d: p.sb ? parseJ(p.sb, null) : null, t: p.sbt || 0 };
  },
  'PUT /api/sub': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['sub.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), d = j && j.d, p = parseJ(u.prefs, {});
    const bad = () => { throw new HttpError(400, 'bad_input', '잠수함 기록 모양이 이상해요'); };
    if (!d || typeof d !== 'object' || Array.isArray(d)) bad();
    const KEYS = ['v', 'rk', 'xp', 'pt', 'cy', 'goal', 'dep', 'off', 'tgt', 'sel', 'al', 'open', 'f'];
    if (Object.keys(d).some(k => !KEYS.includes(k))) bad();
    if (d.f !== undefined && !cleanFleet(d.f)) bad(); // 잠수함 4척 (부대가 없을 때 내 계정에)
    if (d.f !== undefined) d.f = cleanFleet(d.f);
    const n = (x, mx) => typeof x === 'number' && isFinite(x) && x >= 0 && x <= mx;
    const sh = x => x === null || x === undefined || (typeof x === 'string' && x.length <= 40 && /^[0-9a-zA-Z_.:|-]*$/.test(x));
    if (!n(d.v, 9) || !n(d.rk, 999) || !n(d.xp, 1e9) || !n(d.cy, 999) || !n(d.dep, 4e12)) bad();
    if (!['lv', 'mo', 'it'].includes(d.goal)) bad();
    if (d.pt !== null && d.pt !== undefined && !(Array.isArray(d.pt) && d.pt.length === 4 && d.pt.every(x => n(x, 1e6)))) bad();
    if (!Array.isArray(d.off) || d.off.length > 64 || !d.off.every(x => n(x, 1e6))) bad();
    const smallObj = (o, f) => o === null || o === undefined || (typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length <= 8 && Object.keys(o).every(k => /^[a-z]{1,4}$/.test(k) && f(o[k])));
    if (!smallObj(d.tgt, x => n(x, 1e7) || sh(x)) || !smallObj(d.sel, x => n(x, 999)) || !smallObj(d.al, x => n(x, 4e12) || sh(x)) || !sh(d.open)) bad();
    const s = JSON.stringify(d); if (s.length > 3000) throw new HttpError(413, 'too_large', '잠수함 기록이 너무 커요');
    p.sb = s; p.sbt = Date.now();
    await putPrefs(env, u, p);
    return { t: p.sbt };
  },
  /* 부대 잠수함 4척 (같은 부대 사람끼리 한 벌 · 권한 sub.fc: 보기 v · 고치기 w) — 부대가 없으면 { fc: null } */
  'GET /api/fcsub': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (!P['sub.fc'] || P['sub.fc'] === 'h') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const F = (await fcsOf(env)).find(f => f.members.includes(u.id));
    if (!F) return { fc: null };
    const s = await getSetting(env, FCSUB_K(F.id)) || {};
    return { fc: { id: F.id, name: F.name, n: F.members.length }, d: cleanFleet(s.d), t: +s.t || 0, by: typeof s.by === 'string' ? s.by : '', w: P['sub.fc'] === 'w' ? 1 : 0 };
  },
  'PUT /api/fcsub': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['sub.fc'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const len = +(req.headers.get('content-length') || 0); if (len > 4096) throw new HttpError(413, 'too_big', '잠수함 기록이 너무 커요');
    const txt = await req.text(); if (txt.length > 4096) throw new HttpError(413, 'too_big', '잠수함 기록이 너무 커요');
    let j; try { j = JSON.parse(txt); } catch (e) { j = null; }
    if (!j || typeof j !== 'object' || Array.isArray(j) || Object.keys(j).some(k => k !== 'd')) throw new HttpError(400, 'bad_input', '잠수함 기록 모양이 이상해요');
    const d = cleanFleet(j.d); if (!d) throw new HttpError(400, 'bad_input', '잠수함 기록 모양이 이상해요');
    const F = (await fcsOf(env)).find(f => f.members.includes(u.id));
    if (!F) return { fc: null };
    const s = { d, t: Date.now(), by: u.nick };
    await putSetting(env, FCSUB_K(F.id), s);
    return { fc: { id: F.id, name: F.name, n: F.members.length }, d, t: s.t, by: s.by, w: 1 };
  },
  /* 실시간 서버(live/)와 화면이 물어보는 곳: 나는 누구 · 우리 부대 · 제작 표 권한 (부대원 별명은 같은 부대이고 권한이 있을 때만) */
  'GET /api/live': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u), mk = P['sub.make'] || 'h', alb = P['album.ev'] === 'w' || P['album.edit'] === 'w' ? 'w' : P['album.view'] !== 'h' ? 'v' : 'h', me = { id: u.id, nick: u.nick, owner: u.is_owner ? 1 : 0 };
    const F = mk === 'h' ? null : (await fcsOf(env)).find(f => f.members.includes(u.id));
    if (!F) return { u: me, make: mk, alb, fc: null };
    const L = F.members.length ? (await env.DB.prepare(`SELECT id, nick FROM users WHERE id IN (${F.members.map(() => '?').join(',')})`).bind(...F.members).all()).results : [];
    return { u: me, make: mk, alb, fc: { id: F.id, name: F.name, m: L.map(x => x.nick) } };
  },
  /* 퀘스트 진행 (본인 것만 · 권한 quest.sync = 쓰기) — r: 고대무기 '시리즈.직업.단계' · m: 모은 재료 '번호:개수' (36진수 쉼표) · t: 저장한 때 */
  'GET /api/quest': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['quest.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { r: p.qr || '', m: p.qm || '', t: p.qt || 0 };
  },
  'PUT /api/quest': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['quest.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {});
    const okL = (x, n, re) => typeof x === 'string' && x.length <= n && (x === '' || x.split(',').every(t => re.test(t)));
    if (!okL(j.r, 4000, /^[0-9a-z]{1,2}\.[0-9a-z]{1,2}\.[0-9a-z]{1,2}$/)) throw new HttpError(400, 'bad_input', '고대무기 기록 모양이 이상해요');
    if (!okL(j.m || '', 6000, /^[0-9a-z]{1,5}:[0-9a-z]{1,3}$/)) throw new HttpError(400, 'bad_input', '재료 기록 모양이 이상해요');
    p.qr = j.r; p.qm = j.m || ''; p.qt = Date.now();
    await putPrefs(env, u, p);
    return { t: p.qt };
  },
  /* 특수필드 (본인 것만 · 권한 field.sync = 쓰기) — e: 잡은 에우레카 마물 돌발 번호 (36진수 쉼표) · t: 저장한 때 */
  'GET /api/field': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['field.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { e: p.fe || '', t: p.fet || 0 };
  },
  'PUT /api/field': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['field.sync'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {});
    const e = j && j.e;
    if (typeof e !== 'string' || e.length > 4000 || !/^([0-9a-z]{1,6}(,[0-9a-z]{1,6})*)?$/.test(e)) throw new HttpError(400, 'bad_input', '특수필드 기록 모양이 이상해요');
    p.fe = e; p.fet = Date.now();
    await putPrefs(env, u, p);
    return { t: p.fet };
  },
  /* 장비 (본인 것만 · 권한 gear.save = 쓰기) — my: 직업별 내 장비(한 벌 또는 3벌까지 목록) · read: 읽은 강 · t: 저장한 때 */
  'GET /api/gear': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['gear.save'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const p = parseJ(u.prefs, {});
    return { my: parseJ(p.gm, {}), read: Array.isArray(p.gr) ? p.gr : [], t: p.gmt || 0 };
  },
  'PUT /api/gear': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['gear.save'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const len = +(req.headers.get('content-length') || 0); if (len > 65536) throw new HttpError(413, 'too_big', '장비 기록이 너무 커요');
    const txt = await req.text(); if (txt.length > 65536) throw new HttpError(413, 'too_big', '장비 기록이 너무 커요');
    let j; try { j = JSON.parse(txt); } catch (e) { throw new HttpError(400, 'bad_input', '장비 기록 모양이 이상해요'); }
    const c = cleanGear(j); if (!c) throw new HttpError(400, 'bad_input', '장비 기록 모양이 이상해요');
    const gm = JSON.stringify(c.my); if (gm.length > 60000) throw new HttpError(413, 'too_big', '장비 기록이 너무 커요');
    const p = parseJ(u.prefs, {}); p.gm = gm; p.gr = c.read; p.gmt = Date.now();
    await putPrefs(env, u, p);
    return { t: p.gmt };
  },
  /* BiS 주소 불러오기 (권한 gear.bis = 쓰기) — 허용한 곳만 · 6시간 캐시 · 512KB 까지 · 사람마다 시간당 30번 */
  'GET /api/gear/bis': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['gear.bis'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const T = bisTarget(new URL(req.url).searchParams.get('u'));
    if (!T) throw new HttpError(400, 'bad_input', '불러올 수 없는 주소예요');
    const rk = 'gb:' + u.id; if (await limited(env, [[rk, 30]])) throw new HttpError(429, 'slow', '잠시 뒤에 다시 해 주세요');
    await bump(env, rk, 3600);
    const cache = caches.default, ck = new Request('https://gear-bis.cache/' + encodeURIComponent(T.url));
    let r = await cache.match(ck);
    if (!r) {
      let up; try { up = await fetch(T.url, { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' }, redirect: 'error', cf: { cacheTtl: 21600 } }); } catch (e) { throw new HttpError(502, 'upstream', '지금은 불러올 수 없어요'); }
      if (!up.ok) throw new HttpError(502, 'upstream', '지금은 불러올 수 없어요');
      const ln = +(up.headers.get('content-length') || 0); if (ln > 524288) throw new HttpError(502, 'too_big', '세트가 너무 커요');
      const buf = await up.arrayBuffer(); if (buf.byteLength > 524288) throw new HttpError(502, 'too_big', '세트가 너무 커요');
      let data; try { data = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { throw new HttpError(502, 'upstream', '지금은 불러올 수 없어요'); }
      r = new Response(JSON.stringify({ kind: T.kind, data }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=21600' } });
      await cache.put(ck, r.clone());
    }
    return await r.json(); // 라우터가 json() 으로 감싸 CORS 머리를 붙임
  },
  /* 내 부대 · 부대원 집사 (같은 부대원만 봄) */
  'GET /api/fc': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['market.fc'] === 'h') return { fc: null, off: true };
    const F = (await fcsOf(env)).find(f => f.members.includes(u.id));
    const myRet = cleanRet(parseJ(u.prefs, {}).ret), myItems = cleanItems(parseJ(u.prefs, {}).fi), mySell = cleanItems(parseJ(u.prefs, {}).fs);
    if (!F) return { fc: null, ret: myRet, items: myItems, sell: mySell };
    const ids = F.members; if (!ids.length) return { fc: { id: F.id, name: F.name, members: [] }, ret: myRet, items: myItems, sell: mySell };
    const r = await env.DB.prepare(`SELECT id, nick, server, prefs, status FROM users WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
    const members = (r.results || []).filter(x => x.status === 'active').map(x => ({ nick: x.nick, server: x.server, me: x.id === u.id ? 1 : 0, ret: cleanRet(parseJ(x.prefs, {}).ret), items: cleanItems(parseJ(x.prefs, {}).fi), sell: cleanItems(parseJ(x.prefs, {}).fs) }));
    members.sort((a, b) => b.me - a.me || a.nick.localeCompare(b.nick, 'ko'));
    return { fc: { id: F.id, name: F.name, members }, ret: myRet, items: myItems, sell: mySell };
  },
  // 내 집사(ret) · 부대 매장에서 확인할 내 목록 템 번호(items: 즐겨찾기 · 트래킹 · 장바구니) — 보낸 것만 바꿈
  'PUT /api/fc/me': async (env, req) => {
    const u = await auth(env, req), P = await permsOf(env, u);
    if (P['market.fc'] !== 'w') throw new HttpError(403, 'forbidden', '권한이 없어요');
    const j = await body(req), p = parseJ(u.prefs, {});
    if (j.ret !== undefined) p.ret = cleanRet(j.ret);
    if (j.items !== undefined) p.fi = cleanItems(j.items);
    if (j.sell !== undefined) p.fs = cleanItems(j.sell); // 🏠 내가 파는 템 (부대원에게 공유)
    await putPrefs(env, u, p);
    return { ret: cleanRet(p.ret), items: cleanItems(p.fi), sell: cleanItems(p.fs) };
  },
  /* ----- 관리 ----- */
  'GET /api/admin/fcs': async (env, req) => { await adminOf(env, req); return { fcs: await fcsOf(env) }; },
  'PUT /api/admin/fcs': async (env, req) => {
    await adminOf(env, req, true); const j = await body(req), F = cleanFcs(j.fcs);
    await putSetting(env, FCS_K, F); return { fcs: F };
  },
  'GET /api/admin/pending': async (env, req) => {
    await adminOf(env, req);
    const r = await env.DB.prepare("SELECT * FROM users WHERE status = 'pending' ORDER BY created_at DESC").all();
    return { users: (r.results || []).map(pub) };
  },
  'POST /api/admin/approve': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u); if (u.status !== 'pending') throw bad('state', '대기 중인 신청만 수락할 수 있어요');
    // 수락하면 수호자 · 공대는 골라서 같이 (없으면 소속 없음)
    const sq = await knownSquads(env, j.squads);
    await env.DB.prepare("UPDATE users SET status = 'active', role = 'guard', squads = ?, approved_by = ? WHERE id = ?").bind(JSON.stringify(sq), me.id, u.id).run();
    return { ok: true, squads: sq };
  },
  'POST /api/admin/reject': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true); if (u.status !== 'pending') throw bad('state', '대기 중인 신청만 거절할 수 있어요');
    await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id).run(); // 지우면 같은 닉네임으로 다시 신청 가능
    return { ok: true };
  },
  'GET /api/admin/users': async (env, req) => {
    await adminOf(env, req);
    const r = await env.DB.prepare("SELECT * FROM users WHERE status != 'pending' ORDER BY is_owner DESC, nick").all();
    return { users: (r.results || []).map(pub) };
  },
  'GET /api/admin/user': async (env, req, url) => {
    await adminOf(env, req);
    const u = await userById(env, +url.searchParams.get('id')); if (!u) throw new HttpError(404, 'nouser', '그런 사람이 없어요');
    const M = await matrix(env), fc = await inFc(env, u);
    return { user: pub(u), overrides: cleanOverrides(parseJ(u.overrides, {})), perms: effective(u, M, fc), base: baseOf(u, M, fc), fc };
  },
  'GET /api/admin/roles': async (env, req) => {
    await adminOf(env, req);
    return { roles: COLS, role_ko: COL_KO, fc_role: FC_ROLE, fc_only: FC_ONLY, scope_roles: SQ_ROLES, perms: PERMS, scope_defs: SCOPES, matrix: await matrix(env), scopes: await scopes(env), defaults: defaultMatrix(), default_scopes: defaultScopes(), groups: await groupsOf(env) };
  },
  'PUT /api/admin/roles': async (env, req) => {
    await adminOf(env, req, true); const j = await body(req);
    if (j.matrix) await putSetting(env, 'roles2', cleanMatrix(j.matrix));
    if (j.scopes) await putSetting(env, 'scopes2', cleanScopes(j.scopes));
    return { matrix: await matrix(env), scopes: await scopes(env) };
  },
  'PUT /api/admin/overrides': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u);
    const ov = cleanOverrides(j.overrides), base = baseOf(u, await matrix(env), await inFc(env, u));
    Object.keys(ov).forEach(k => { if (ov[k] === base[k]) delete ov[k]; }); // 역할 기본값과 같으면 따로 안 둠
    await env.DB.prepare('UPDATE users SET overrides = ? WHERE id = ?').bind(JSON.stringify(ov), u.id).run();
    return { overrides: ov };
  },
  /* 사람별 공대 소속 {공대id: 'member' 공대원 | 'lead' 공대장} — 빠진 공대는 「소속 아님」 */
  'POST /api/admin/squads': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u); if (u.is_owner) throw bad('owner', '주인은 모든 공대를 볼 수 있어요');
    const sq = await knownSquads(env, j.squads);
    await env.DB.prepare('UPDATE users SET squads = ? WHERE id = ?').bind(JSON.stringify(sq), u.id).run();
    return { ok: true, squads: sq };
  },
  /* 사람별 「공대 안 이름」 — 전투 기록 속 이름과 계정을 이어 줌 (점수 가리기의 「나」 판정). 본인은 못 바꿈(관리 권한만) */
  'POST /api/admin/raid-name': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u);
    const name = cleanRaidName(j.name);
    try { await env.DB.prepare('UPDATE users SET raid_name = ? WHERE id = ?').bind(name, u.id).run(); }
    catch (e) { throw new HttpError(500, 'no_column', '계정 표에 「공대 안 이름」 칸이 아직 없어요. D1 Console 에서 migrate-3-raid-name.sql 을 먼저 실행해 주세요'); }
    return { ok: true, raid_name: name };
  },
  /* 공대 목록 맞추기 (주인 브라우저가 공격대 데이터를 읽을 때) → 공대마다 열쇠를 같이 돌려줌 (주인만) */
  'PUT /api/admin/groups': async (env, req) => {
    const me = await auth(env, req), j = await body(req);
    if (!me.is_owner) throw new HttpError(403, 'forbidden', '주인만 할 수 있어요');
    const G = cleanGroups(j.groups); await putSetting(env, GROUPS_K, G);
    return { groups: G, squad_keys: await keysFor(env, G.map(g => g.id)), seed_ok: seedOk(env) };
  },
  'POST /api/admin/suspend': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true); if (u.status === 'pending') throw bad('state', '대기 중인 신청은 거절해 주세요');
    const on = j.suspended !== false;
    await env.DB.prepare('UPDATE users SET status = ?, token_ver = token_ver + 1 WHERE id = ?').bind(on ? 'suspended' : 'active', u.id).run();
    return { ok: true, status: on ? 'suspended' : 'active' };
  },
  // 계정 완전 삭제: 사람 줄 자체를 지움(되돌릴 수 없음) · 주인 계정 · 내 계정은 못 지움
  'POST /api/admin/delete': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true); if (u.is_owner) throw new HttpError(403, 'forbidden', '주인 계정은 지울 수 없어요');
    if (String(j.confirm || '') !== u.nick) throw bad('confirm', '확인용 닉네임이 맞지 않아요');
    await env.DB.prepare('UPDATE users SET approved_by = NULL WHERE approved_by = ?').bind(u.id).run();
    await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id).run(); // 지우면 같은 닉네임으로 다시 신청 가능
    return { ok: true };
  },
  'POST /api/admin/reset-password': async (env, req) => {
    const me = await adminOf(env, req, true), j = await body(req), u = await userById(env, +j.id);
    guard(me, u, true);
    const pw = tempPw(), h = await hashPw(pw, iterOf(env));
    await env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change = 1, token_ver = token_ver + 1 WHERE id = ?').bind(h.hash, h.salt, h.iter, u.id).run();
    return { temp: pw }; // 이번 한 번만 보여 줌 (저장 안 함)
  }
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(env, req), origin = req.headers.get('Origin');
    if (req.method === 'OPTIONS') return new Response(null, { status: origin && !h['Access-Control-Allow-Origin'] ? 403 : 204, headers: h });
    if (origin && !h['Access-Control-Allow-Origin']) return json({ error: 'origin', message: '허용되지 않은 주소예요' }, 403, h);
    const fn = routes[req.method + ' ' + url.pathname];
    if (!fn) return json({ error: 'notfound', message: '없는 주소예요' }, 404, h);
    try { return json(await fn(env, req, url), 200, h); }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.code, message: e.message }, e.status, h);
      console.error(e && e.stack || e);
      return json({ error: 'server', message: '서버 오류예요. 잠시 뒤 다시 해 주세요' }, 500, h);
    }
  }
};
