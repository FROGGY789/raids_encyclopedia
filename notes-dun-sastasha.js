/* notes-dun-sastasha.js — 사스타샤 침식 동굴 (4인 던전 · 일반)
 * 열쇠 dun-sastasha · 페이즈 dsa1~dsa4 · lv 15 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 · 보스 문서) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 지명)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-sastasha */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, stack, chain } = H;

  // ── 도우미 ──
  const RN = ['T1', 'H1', 'D1', 'D2'];
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const CN = (xy, dir, w, len, sq, k = 'bad', gq) => Object.assign({ z: 'cone', xy, dir, w, len, k }, sq ? { sq } : {}, gq ? { gq } : {});

  // ── 보스 · 몹 ──
  const CH = '도륙자', MAD = '매디슨 선장', CREW = '선장의 부하', CREW2 = '선장의 부하#2', DOG = '괴혈병 걸린 개', DEN = '범고래이빨 덴', ADD = '창살 쫄';
  const BC = { [CH]: '#4f8fb0', [MAD]: '#a0522d', [CREW]: '#8a6a4a', [DOG]: '#7a6a50', [DEN]: '#2f6a8a', [ADD]: '#4a7a9a' };
  const BXY = [0, -10];
  const BOSS = (n, o = {}) => B(n, BXY, BC[n], Object.assign({ r: 14 }, o));
  // 기본 자리: T1 북쪽(보스 정면) · D1 보스 옆 · H1 · D2 남쪽 조금 떨어져서
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);
  const GR = { NE: P(45, 84), SE: P(135, 84), SW: P(225, 84), NW: P(315, 84) };

  H.add({
    key: 'dun-sastasha', raid: '사스타샤 침식 동굴', names: ['사스타샤 침식 동굴'], en: ['sastasha'], lv: 15,
    RN, BC,
    ov: { title: '한눈에 보는 사스타샤 침식 동굴', one: '해적단이 거점으로 쓰는 해안 동굴 던전. 보스는 도륙자 → 매디슨 선장(2회) → 범고래이빨 덴 순서입니다.',
      lines: ['도륙자는 **올바른 색 산호**를 조사해야 나타남: 정답 색은 「막다른 곳」의 피 묻은 쪽지', '중반에는 **선장실 열쇠 → 잠수부문 열쇠** 순서로 문을 열고 진행', '덴은 **네 모서리 창살**에서 쫄: 끓어오르는 창살을 조사하면 등장을 막음'],
      text: '입장: 서부 라노시아 (X:28, Y:21) · 퀘스트 「사스타샤에 도전하는 자」 완료 후. 첫 보스는 쪽지 색과 같은 산호를 조사해야 나타나고, 매디슨 선장은 두 번 싸웁니다. 마지막 범고래이빨 덴은 정면 부채꼴과 창살 쫄을 조심합니다.',
      flow: [['도륙자', '산호 조사', '전기 수염 = 원 밖', '#4f8fb0'], ['매디슨 선장 (첫 번째)', '부하 2명 모아 잡기', '전투 후 도주', '#a0522d'], ['매디슨 선장 (두 번째)', '모래 뿌리기 = 해제', '50% = 괴혈병 걸린 개', '#8a4a2a'], ['범고래이빨 덴', '물탄환 = 정면 비우기', '창살 조사', '#2f6a8a']] },
    PH: chain([
      /* ---------------- 도륙자 ---------------- */
      { id: 'dsa1', name: '준비 · 도륙자', color: '#4f8fb0',
        wake: '「막다른 곳」의 피 묻은 쪽지에서 정답 색을 확인한 뒤, 같은 색 산호를 조사하면 도륙자가 나타납니다.',
        cards: [
          { h: '준비 · 4인 기본 자리 · 산호 조사로 도륙자 등장', cast: '',
            cap: '쪽지에 적힌 색 = 조사할 산호 색 · 파티는 T1 · H1 · D1 · D2 넷',
            d: [B('산호 1', P(300, 72), '#d87a7a', { r: 10 }), B('산호 2', P(0, 80), '#6aa0d8', { r: 10 }), B('산호 3', P(60, 72), '#6ac08a', { r: 10 }), BOSS(CH, { sq: 2 })],
            start: ENTRY,
            steps: [
              '[산호] 조사: 「막다른 곳」의 쪽지에 적힌 색과 같은 산호를 한 사람(예: D2)이 조사합니다.',
              '[도륙자] 등장: 올바른 산호를 조사하면 도륙자가 나타납니다.',
              '[기본 자리] T1이 도륙자를 잡고 정면에 섭니다: D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.'
            ],
            seq: [
              { s: '산호 조사', mv: { D2: P(0, 66) } },
              { s: '도륙자 등장', mv: { D2: [14, 44] } },
              { s: '기본 자리', mv: HOME, tg: { T1: CH, D1: CH, D2: CH } }
            ],
            seqMap: [1, 2, 3],
            kp: ['쪽지 색 = 산호 색', 'T1 정면 · 나머지 옆과 뒤'] },

          { h: '전기 수염 = 보스 둘레 원 · 맞으면 마비 → 원 밖으로', cast: '전기 수염',
            cap: '피해는 없지만 맞으면 마비 · 시전이 보이면 보스 주변 범위 밖으로',
            d: [BOSS(CH), ZC(BXY, 30, 1, 'warn', 1), ZC(BXY, 30, 2, 'bad', 2, { dl: 0.5 })],
            start: HOME,
            steps: [
              '[전기 수염 전조] 시전이 보이면: 곧 도륙자 둘레 원형 범위가 옵니다. 피해는 없지만 맞으면 마비에 걸립니다.',
              '[전기 수염] T1 · D1도 원 밖으로 벗어납니다: 원이 터질 때 밖에 있으면 괜찮습니다.',
              '[기본 자리] 다시 붙기: 원이 사라지면 보스 곁으로 돌아가 공격합니다.'
            ],
            seq: [
              { s: '원 예고', cast: '전기 수염', by: CH },
              { s: '원 밖으로', mv: { T1: [0, -48], D1: [30, 18] } },
              { s: '다시 붙기', mv: { T1: HOME.T1, D1: HOME.D1 } }
            ],
            seqMap: [1, 2, 3],
            kp: ['전기 수염 = 원 밖으로', '맞으면 마비'] }
        ] },

      /* ---------------- 매디슨 선장 (첫 번째) ---------------- */
      { id: 'dsa2', name: '매디슨 선장 (첫 번째)', color: '#a0522d',
        wake: '매디슨 선장은 부하 2명과 함께 싸웁니다. 이번 전투가 끝나면 선장은 도주합니다.',
        cards: [
          { h: '부하 2명과 함께 = T1이 한곳에 모아 잡기 · 전투 후 선장 도주', cast: '육중한 일격',
            cap: '부하는 주 대상(T1)에게 「육중한 일격」으로 약간의 추가 피해 · 탱커가 선장과 부하를 함께 잡고 처리',
            d: [BOSS(MAD, { gq: 5, out: 'fade' }), B(CREW, [-42, -26], BC[CREW], { r: 10, gq: 4 }), B(CREW2, [42, -26], BC[CREW], { r: 10, gq: 4, nl: 1 })],
            start: ENTRY,
            steps: [
              '[매디슨 선장] 부하 2명과 함께 싸웁니다: T1이 선장과 부하를 한곳에 모아 잡습니다.',
              '[육중한 일격] 부하가 주 대상(T1)에게 약간의 추가 피해를 줍니다: H1은 T1 체력을 관리합니다.',
              '[선장의 부하] 함께 공격: 모아 둔 채로 D1 · D2가 부하를 공격합니다.',
              '[선장의 부하] 처치: 부하가 쓰러집니다.',
              '[도주] 전투 후: 매디슨 선장은 도주합니다.'
            ],
            seq: [
              { s: '한곳에 모으기', mv: HOME, bm: { [CREW]: [-14, -26], [CREW2]: [14, -26] }, tg: { T1: MAD } },
              { s: '부하 공격', cast: '육중한 일격', by: CREW },
              { s: '함께 공격', tg: { D1: CREW2, D2: CREW } },
              { s: '부하 처치', tg: { D1: MAD, D2: MAD } },
              { s: '선장 도주', bm: { [MAD]: [0, -80] } }
            ],
            seqMap: [1, 2, 3, 4, 5],
            kp: ['선장 + 부하 = 한곳에 모아서', '선장은 도주 → 다시 만남'] }
        ] },

      /* ---------------- 매디슨 선장 (두 번째) ---------------- */
      { id: 'dsa3', name: '매디슨 선장 (두 번째)', color: '#8a4a2a',
        wake: '다시 만난 매디슨 선장은 부하 2명과 함께 나오고, 체력 50%에서 괴혈병 걸린 개가 합류합니다.',
        cards: [
          { h: '두 번째 전투 · 재빠른 검격 · 모래 뿌리기 = 약화 해제', cast: '모래 뿌리기',
            cap: '재빠른 검격 = T1에게 약한 추가 피해 · 모래 뿌리기 = T1 명중률 감소(해제 가능한 약화 효과)',
            d: [BOSS(MAD), B(CREW, [-42, -26], BC[CREW], { r: 10 }), B(CREW2, [42, -26], BC[CREW], { r: 10, nl: 1 })],
            start: ENTRY,
            steps: [
              '[매디슨 선장] 다시 부하 2명과 함께 싸웁니다: T1이 한곳에 모아 잡습니다.',
              '[재빠른 검격] 선장이 T1에게 약한 추가 피해를 줍니다: H1은 T1 체력을 관리합니다.',
              '[모래 뿌리기] T1에게 명중률 감소가 걸립니다: 해제 가능한 약화 효과라 H1이 해제합니다.',
              '[육중한 일격] 부하도 T1에게 추가 피해를 줍니다: 모아 둔 채로 함께 공격합니다.'
            ],
            seq: [
              { s: '한곳에 모으기', mv: HOME, bm: { [CREW]: [-14, -26], [CREW2]: [14, -26] }, tg: { T1: MAD, D1: CREW2, D2: CREW } },
              { s: '재빠른 검격', cast: '재빠른 검격', by: MAD },
              { s: '약화 해제', cast: '모래 뿌리기', by: MAD, mk: ['T1'], mkc: '#c9a24a' },
              { s: '부하 공격', cast: '육중한 일격', by: CREW, mk: [] }
            ],
            seqMap: [1, 2, 3, 4],
            fx: [['d', '명중률 감소', 'T1', '모래 뿌리기', '해제']],
            kp: ['모래 뿌리기 = H1이 해제', '부하는 계속 모아 둠'] },

          { h: '체력 50% = 괴혈병 걸린 개 합류 → T1이 모아 함께 처리', cast: '',
            cap: '선장 체력 50%에서 괴혈병 걸린 개 여러 마리가 합류 · 탱커가 모아서 함께 처리',
            d: [BOSS(MAD), B(CREW, [-14, -26], BC[CREW], { r: 10 }), B(CREW2, [14, -26], BC[CREW], { r: 10, nl: 1 }),
              B(DOG, P(270, 84), BC[DOG], { r: 10, sq: 1, gq: 4 }), B(DOG + '#2', P(90, 84), BC[DOG], { r: 10, sq: 1, gq: 4, nl: 1 }), B(DOG + '#3', P(240, 88), BC[DOG], { r: 10, sq: 1, gq: 4, nl: 1 })],
            start: HOME,
            steps: [
              '[괴혈병 걸린 개] 선장 체력 50%: 괴혈병 걸린 개 여러 마리가 합류합니다.',
              '[괴혈병 걸린 개] 모으기: T1이 개를 선장 곁으로 모읍니다.',
              '[괴혈병 걸린 개] 함께 공격: 모인 개와 선장 일행을 한꺼번에 공격합니다.',
              '[괴혈병 걸린 개] 처치: 개가 쓰러지면 남은 적을 마저 공격합니다.'
            ],
            seq: [
              { s: '개 합류', tg: { D1: MAD, D2: MAD } },
              { s: '개 모으기', bm: { [DOG]: [-26, -40], [DOG + '#2']: [26, -40], [DOG + '#3']: [-10, -52] }, tg: { T1: DOG } },
              { s: '함께 공격', tg: { D1: DOG + '#2', D2: DOG } },
              { s: '개 처치', tg: { T1: MAD, D1: MAD, D2: MAD } }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['50% = 개 합류', 'T1이 모아서 한꺼번에'] }
        ] },

      /* ---------------- 범고래이빨 덴 ---------------- */
      { id: 'dsa4', name: '범고래이빨 덴', color: '#2f6a8a',
        wake: '마지막 보스. 정면 부채꼴(물탄환)은 T1 쪽으로 나가고, 방 네 모서리 창살에서 쫄이 나옵니다.',
        cards: [
          { h: '직선 찌르기 · 물탄환 = T1 방향 부채꼴 · 맞으면 침묵', cast: '물탄환',
            cap: '물탄환은 주 대상(T1) 방향 부채꼴 · T1 말고는 보스와 T1 사이 정면에 서지 않음',
            d: [BOSS(DEN), CN(BXY, 0, 90, 56, 3, 'warn', 3), CN(BXY, 0, 90, 56, 4, 'bad', 4)],
            start: ENTRY,
            steps: [
              '[범고래이빨 덴] T1이 보스를 잡습니다: H1 · D1 · D2는 보스와 T1 사이 정면에 서지 않습니다.',
              '[직선 찌르기] T1에게 약한 추가 피해를 줍니다: H1은 T1 체력을 관리합니다.',
              '[물탄환 전조] 시전이 보이면: 곧 T1 방향 부채꼴 범위가 옵니다. 맞으면 침묵에 걸립니다.',
              '[물탄환] 부채꼴 범위: 정면을 비워 두면 T1만 맞습니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: DEN, D1: DEN, D2: DEN } },
              { s: '직선 찌르기', cast: '직선 찌르기', by: DEN },
              { s: '부채꼴 예고', cast: '물탄환', by: DEN },
              { s: '정면 비우기', face: 0 }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['물탄환 = T1 방향 부채꼴', '정면은 T1만'] },

          { h: '네 모서리 창살 = 끓어오르면 조사해서 쫄 막기 · 쫄은 D2가 처리', cast: '',
            cap: '물이 끓어오르는 창살에서 쫄 등장 · 조사하면 막을 수 있음 · 원거리 딜러가 창살 근처에서 처리 · 쫄에게 공격받는 캐스터는 탱커 쪽으로',
            d: [BOSS(DEN), B('북동 창살', GR.NE, '#7a7f88', { r: 10 }), B('남동 창살', GR.SE, '#7a7f88', { r: 10 }), B('남서 창살', GR.SW, '#7a7f88', { r: 10 }), B('북서 창살', GR.NW, '#7a7f88', { r: 10 }),
              ZC(GR.NE, 12, 1, 'buf', 2, { c: '#4a90d0' }), ZC(GR.SW, 12, 3, 'buf', 3, { c: '#4a90d0' }), B(ADD, P(225, 70), BC[ADD], { r: 10, sq: 3, gq: 6 })],
            start: HOME,
            steps: [
              '[북동 창살] 물이 끓어오릅니다: 그대로 두면 이 창살에서 쫄이 나옵니다.',
              '[창살 조사] 끓어오르는 창살을 조사하면 쫄 등장을 막을 수 있습니다: 가까운 D2가 조사합니다.',
              '[창살 쫄] 조사하지 못한 창살(예: 남서)에서는 쫄이 나옵니다.',
              '[창살 쫄] 처리: D2가 창살 근처에서 공격합니다.',
              '[창살 쫄] 쫄에게 공격받는 캐스터(예: D2)는 T1 쪽으로 이동합니다.',
              '[창살 쫄] 처치: T1 곁에서 함께 공격해 쓰러뜨립니다.'
            ],
            seq: [
              { s: '북동 창살 끓음' },
              { s: '창살 조사', mv: { D2: P(45, 66) } },
              { s: '남서 창살 쫄' },
              { s: '창살 근처에서', mv: { D2: P(215, 48) }, tg: { D2: ADD } },
              { s: '탱커 쪽으로', mv: { D2: [-14, -40] }, bm: { [ADD]: [-30, -44] }, tg: { T1: ADD } },
              { s: '쫄 처치', tg: { D1: ADD } }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            kp: ['끓는 창살 = 조사해서 막기', '쫄에게 맞는 캐스터 = T1 쪽으로'] }
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/Sastasha'],
      ['공개 위키 · 보스 문서 (도륙자)', 'https://ffxiv.consolegameswiki.com/wiki/Chopper'],
      ['공개 위키 · 보스 문서 (매디슨 선장)', 'https://ffxiv.consolegameswiki.com/wiki/Captain_Madison'],
      ['공개 위키 · 보스 문서 (범고래이빨 덴)', 'https://ffxiv.consolegameswiki.com/wiki/Denn_the_Orcatoothed'],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 영문 상태 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Status.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 상태 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Status.csv'],
      ['게임 데이터 · 한글 지명', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/PlaceName.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 · 보스 문서와 한섭 · 영문 게임 데이터(기술 · 몹 · 지명 이름)를 대조해 씀 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리는 예시 · 확인 못 함: 매디슨 선장 부하의 이름(「선장의 부하」로 표시) · 산호 색 이름 · 두 번째 선장 전투가 끝나는 조건 · 창살 쫄의 이름'
  });
})();
