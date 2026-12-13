/* notes-dun-haukke.js — 하우케타 별궁 (4인 던전 · 일반)
 * 열쇠 dun-haukke · 페이즈 dhk1~dhk3 · lv 28 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 · 보스 · 몹 문서) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 상태 · 물건)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-haukke */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, stack, chain } = H;

  // ── 도우미 ──
  const RN = ['T1', 'H1', 'D1', 'D2'];
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const CN = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);

  // ── 보스 · 몹 ──
  const CL = '부인의 청지기', JE = '별궁의 광대', ST = '별궁의 집사장', AM = '레이디 아망딘', SE = '별궁의 경비원', HM = '부인의 하녀';
  const BC = { [CL]: '#6a4a7a', [JE]: '#b0508a', [ST]: '#5a5a7a', [AM]: '#8a3a6a', [SE]: '#7a7a8a', [HM]: '#a08aa0' };
  const BXY = [0, -10];
  const BOSS = (n, o = {}) => B(n, BXY, BC[n], Object.assign({ r: 14 }, o));
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);
  const RED = '#d24545', CUT = '#3d7ad0', EYE = '#9b59d0', CHARM = '#e070b0';

  H.add({
    key: 'dun-haukke', raid: '하우케타 별궁', names: ['하우케타 별궁'], en: ['haukke manor'], lv: 28,
    RN, BC,
    ov: { title: '한눈에 보는 하우케타 별궁', one: '요마가 들끓는 귀족 저택 던전. 부인의 청지기 → 별궁의 광대 · 별궁의 집사장 → 레이디 아망딘 순서이고, 시전 방해와 기절로 막을 기술이 많습니다.',
      lines: ['잠긴 방이 많아 **작은 열쇠 → 겨우살이 열쇠 → 패랭이꽃 열쇠 → 피로 쓴 쪽지** 순서로 모아 진행', '곁방의 보물상자는 가치가 낮아 보통 건너뜀', '시전 방해 = 보이드 파이라 · 얼음 보호막 · 보이드 파이가 · 보이드 선더가 / 기절 = 암흑의 안개 · 영혼 흡수'],
      text: '입장: 검은장막 숲 중부삼림 (X:9, Y:22) · 퀘스트 「다르탕쿠르 가의 비극」 완료 후. 레이디 아망딘의 별궁의 경비원(석화의 시선)에게서는 시선을 돌리고, 부인의 하녀는 처치합니다.',
      flow: [['부인의 청지기', '달콤한 검격 = 보스를 파티 반대쪽으로', '보이드 파이라 = 끊기 · 암흑의 안개 = 기절', '#6a4a7a'], ['별궁의 광대 · 별궁의 집사장', '광대 먼저 · 얼음 보호막 = 끊기', '영혼 흡수 = 기절', '#b0508a'], ['레이디 아망딘', '경비원 = 시선 돌리기 · 하녀 = 처치', '현혹의 안개 = 유혹 → 풀리면 시선 돌리기', '#8a3a6a']] },
    PH: chain([
      /* ---------------- 부인의 청지기 ---------------- */
      { id: 'dhk1', name: '준비 · 부인의 청지기', color: '#6a4a7a',
        wake: '첫 보스. 예고 없는 부채꼴(달콤한 검격)이 있으니 탱커가 보스를 파티 반대쪽으로 돌립니다.',
        cards: [
          { h: '준비 · 4인 기본 자리 · 달콤한 검격 = 예고 없는 부채꼴 → 보스를 파티 반대쪽으로', cast: '',
            cap: '달콤한 검격 = 예고 없는 부채꼴 근접 공격(방어력이 낮은 파티원에게 큰 물리 피해) · T1이 보스를 파티 반대쪽으로 돌림',
            d: [BOSS(CL), CN(BXY, 0, 90, 46, 2, 'bad', 2)],
            start: ENTRY,
            steps: [
              `[${CL}] 기본 자리: T1이 보스를 잡고 파티 반대쪽(예: 북쪽)으로 돌려 세웁니다. D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`,
              '[달콤한 검격] 예고 없는 부채꼴: 방어력이 낮은 사람이 맞으면 큰 물리 피해를 받으므로 T1 말고는 보스 정면에 서지 않습니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: CL, D1: CL, D2: CL } },
              { s: '정면 부채꼴', mk: ['T1'], mkc: RED }
            ],
            seqMap: [1, 2],
            kp: ['보스 정면 = T1만', '달콤한 검격 = 예고 없음'] },

          { h: '보이드 파이라 = 시전 방해 · 암흑의 안개 = 기절로 막기', cast: '보이드 파이라',
            cap: '보이드 파이라 = 주로 멀리 있는 파티원(원거리 딜러 · 힐러)을 노리는 범위 마법 → 시전 방해 · 암흑의 안개 = 보스 중심의 넓은 범위 마법 → 기절',
            d: [BOSS(CL)],
            start: HOME,
            steps: [
              '[보이드 파이라 전조] 시전이 보이면: 주로 보스와 떨어진 파티원(H1 · D2)을 노리는 범위 마법입니다.',
              '[보이드 파이라] 시전 방해: 시전 방해 기술이 있는 사람(예: T1)이 끊습니다.',
              '[암흑의 안개 전조] 시전이 보이면: 보스 중심의 넓은 범위 마법입니다.',
              '[암흑의 안개] 기절로 막기: 기절 기술이 있는 사람(예: D1)이 보스를 기절시켜 막습니다.'
            ],
            seq: [
              { s: '먼 사람 노림', cast: '보이드 파이라', by: CL, mk: ['H1', 'D2'], mkc: RED },
              { s: '끊기', mk: ['T1'], mkc: CUT },
              { s: '넓은 범위', cast: '암흑의 안개', by: CL, mk: [] },
              { s: '기절', mk: ['D1'], mkc: CUT }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['보이드 파이라 = 끊기', '암흑의 안개 = 기절'] }
        ] },

      /* ---------------- 별궁의 광대 · 별궁의 집사장 ---------------- */
      { id: 'dhk2', name: '별궁의 광대 · 별궁의 집사장', color: '#b0508a',
        wake: '두 마리를 함께 상대합니다. 피해량이 크고 체력이 낮은 광대를 먼저 쓰러뜨립니다.',
        cards: [
          { h: '광대 먼저 처치 · 얼음 보호막 = 시전 방해 · 영혼 흡수 = 집사장 기절', cast: '얼음 보호막',
            cap: '별궁의 광대 = 피해량이 크고 체력이 낮아 먼저 처치 · 얼음 보호막(광대) = 시전 방해 · 영혼 흡수(집사장) = 자신 중심의 넓은 범위 마법 → 기절',
            d: [B(JE, [-16, -12], BC[JE], { r: 11, gq: 3 }), B(ST, [16, -12], BC[ST], { r: 13 })],
            start: ENTRY,
            steps: [
              `[${JE} · ${ST}] 기본 자리: T1이 앞에서 두 마리를 잡고, 나머지는 광대를 먼저 공격합니다. 광대는 피해량이 크고 체력이 낮습니다.`,
              '[얼음 보호막] 광대의 시전: 시전 방해 기술이 있는 사람(예: T1)이 끊습니다.',
              `[${JE}] 처치: 광대가 쓰러지면 집사장을 공격합니다.`,
              '[영혼 흡수 전조] 집사장의 시전: 자신 중심의 넓은 범위 마법입니다.',
              '[영혼 흡수] 기절로 막기: 기절 기술이 있는 사람(예: D1)이 집사장을 기절시킵니다.'
            ],
            seq: [
              { s: '광대 먼저', mv: HOME, tg: { T1: ST, D1: JE, D2: JE } },
              { s: '끊기', cast: '얼음 보호막', by: JE, mk: ['T1'], mkc: CUT },
              { s: '광대 처치', mk: [] },
              { s: '집사장 시전', cast: '영혼 흡수', by: ST, tg: { D1: ST, D2: ST } },
              { s: '기절', mk: ['D1'], mkc: CUT }
            ],
            seqMap: [1, 2, 3, 4, 5],
            kp: ['광대 먼저', '얼음 보호막 = 끊기 · 영혼 흡수 = 기절'] }
        ] },

      /* ---------------- 레이디 아망딘 ---------------- */
      { id: 'dhk3', name: '레이디 아망딘', color: '#8a3a6a',
        wake: '최종 보스. 시전 방해 · 기절로 막을 기술이 많고, 경비원(시선 공격)과 하녀(스톤스킨)를 부릅니다.',
        cards: [
          { h: '기본 자리 · 보이드 선더가 · 보이드 파이가 = 시전 방해 · 암흑의 안개 = 기절', cast: '보이드 선더가',
            cap: '보이드 선더가 = 탱커 대상 강공격(시전 방해 가능 · 못 끊으면 방어 기술) · 보이드 파이가 = 시전 방해 · 암흑의 안개 = 보스 중심의 넓은 범위 마법 → 기절',
            d: [BOSS(AM)],
            start: ENTRY,
            steps: [
              `[${AM}] 기본 자리: T1이 보스를 잡고 정면에 서고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`,
              '[보이드 선더가] T1 대상 강공격: 가능하면 시전 방해로 끊고(예: T1), 못 끊으면 T1은 방어 기술로 피해를 낮추고 H1이 T1 체력을 관리합니다.',
              '[보이드 파이가] 시전 방해: 시전 방해 기술이 있는 다른 사람(예: D2)이 끊습니다.',
              '[암흑의 안개] 기절로 막기: 보스 중심의 넓은 범위 마법이므로 기절 기술이 있는 사람(예: D1)이 보스를 기절시킵니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: AM, D1: AM, D2: AM } },
              { s: '탱커 강공격', cast: '보이드 선더가', by: AM, mk: ['T1'], mkc: RED },
              { s: '끊기', cast: '보이드 파이가', by: AM, mk: ['D2'], mkc: CUT },
              { s: '기절', cast: '암흑의 안개', by: AM, mk: ['D1'], mkc: CUT }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['보이드 선더가 · 보이드 파이가 = 끊기', '암흑의 안개 = 기절'] },

          { h: '별궁의 경비원 = 석화의 시선 (큰 보라색 눈 표식) → 시선 돌리기', cast: '석화의 시선',
            cap: '보스가 별궁의 경비원을 소환 · 경비원의 시선 공격 석화의 시선(큰 보라색 눈 표식) → 경비원에게서 시선을 돌리거나 보스와 경비원 사이에 서서 계속 공격',
            d: [BOSS(AM), B(SE, [0, 76], BC[SE], { r: 12, sq: 1 })],
            start: HOME,
            steps: [
              `[${SE}] 등장: 보스가 경비원을 소환합니다(예: 남쪽).`,
              '[석화의 시선 전조] 큰 보라색 눈 표식: 경비원이 시선 공격을 준비합니다.',
              '[석화의 시선] 시선 돌리기: 경비원에게서 등을 돌리거나, 보스와 경비원 사이에 서서 보스를 바라보며 계속 공격합니다.'
            ],
            seq: [
              { s: '경비원 소환', face: 180 },
              { s: '눈 표식', cast: '석화의 시선', by: SE, mk: [SE], mkc: EYE },
              { s: '시선 돌리기', pface: { '*': 'away:' + SE }, mk: [] }
            ],
            seqMap: [1, 2, 3],
            kp: ['석화의 시선 = 경비원에게 등', '보스와 경비원 사이에서 공격'] },

          { h: '부인의 하녀 = 보스에게 스톤스킨 → 하녀 처치', cast: '스톤스킨',
            cap: '보스가 대상 지정이 가능한 부인의 하녀를 소환 · 하녀가 보스에게 스톤스킨 → 하녀를 처치',
            d: [BOSS(AM), B(HM, [-40, -20], BC[HM], { r: 9, sq: 1, gq: 4 })],
            start: HOME,
            steps: [
              `[${HM}] 등장: 보스가 대상 지정이 가능한 하녀를 소환합니다.`,
              '[스톤스킨] 하녀가 보스에게: 보스에게 스톤스킨을 겁니다.',
              `[${HM}] 공격: D1 · D2가 하녀를 공격합니다(예).`,
              '[하녀 처치] 보스로: 하녀가 쓰러지면 다시 보스를 공격합니다.'
            ],
            seq: [
              { s: '하녀 소환', face: 270 },
              { s: '스톤스킨', cast: '스톤스킨', by: HM, beam: { from: HM, to: AM, c: '#c0a060' } },
              { s: '하녀 공격', mv: { D1: [-22, 6], D2: [-30, 24] }, tg: { D1: HM, D2: HM } },
              { s: '하녀 처치', mv: { D1: HOME.D1, D2: HOME.D2 }, mvAfter: true, tg: { D1: AM, D2: AM } }
            ],
            seqMap: [1, 2, 3, 4],
            fx: [['e', '스톤스킨', AM, '부인의 하녀', '하녀 처치']],
            kp: ['부인의 하녀 = 처치'] },

          { h: '현혹의 안개 = 경비원 재소환 + 유혹 → 풀리면 곧바로 시선 돌리기', cast: '현혹의 안개',
            cap: '경비원을 한 번 더 소환 → 보스가 전장 한쪽으로 순간이동해 유혹 · 유혹 중에는 보스 쪽으로 천천히 걸어감 · 그동안 경비원이 석화의 시선 → 유혹이 풀리면 곧바로 시선 돌리기',
            d: [BOSS(AM), B(SE, [-66, 30], BC[SE], { r: 12, sq: 1 })],
            start: HOME,
            steps: [
              `[${SE}] 다시 등장: 보스가 경비원을 한 번 더 소환합니다.`,
              '[현혹의 안개] 순간이동: 보스가 전장 한쪽(예: 동쪽)으로 순간이동해 유혹을 겁니다.',
              '[유혹] 보스 쪽으로 천천히 걸어감: 그동안 경비원이 석화의 시선을 시전합니다.',
              '[석화의 시선] 유혹이 풀리면 곧바로: 경비원에게서 시선을 돌립니다.'
            ],
            seq: [
              { s: '경비원 재소환', face: 240 },
              { s: '순간이동 · 유혹', cast: '현혹의 안개', by: AM, bm: { [AM]: { to: [62, -10], tp: 1 } }, mk: RN, mkc: CHARM },
              { s: '천천히 걸어감', cast: '석화의 시선', by: SE, mv: { T1: [30, -26], D1: [36, 2], H1: [18, 24], D2: [34, 22] }, dur: 2.6 },
              { s: '시선 돌리기', pface: { '*': 'away:' + SE }, mk: [] }
            ],
            seqMap: [1, 2, 3, 4],
            fx: [['d', '유혹', '파티원', '현혹의 안개', '풀릴 때까지 기다림']],
            kp: ['유혹 중 = 보스 쪽으로 걸어감', '풀리면 곧바로 경비원에게 등'] }
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/Haukke_Manor'],
      ['공개 위키 · 보스 문서 (부인의 청지기)', 'https://ffxiv.consolegameswiki.com/wiki/Manor_Claviger'],
      ['공개 위키 · 보스 문서 (별궁의 광대)', 'https://ffxiv.consolegameswiki.com/wiki/Manor_Jester'],
      ['공개 위키 · 보스 문서 (별궁의 집사장)', 'https://ffxiv.consolegameswiki.com/wiki/Manor_Steward'],
      ['공개 위키 · 보스 문서 (레이디 아망딘)', 'https://ffxiv.consolegameswiki.com/wiki/Lady_Amandine'],
      ['공개 위키 · 몹 문서 (별궁의 경비원)', 'https://ffxiv.consolegameswiki.com/wiki/Manor_Sentry'],
      ['공개 위키 · 몹 문서 (부인의 하녀)', "https://ffxiv.consolegameswiki.com/wiki/Lady's_Handmaiden"],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 상태 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Status.csv'],
      ['게임 데이터 · 한글 아이템 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/EventItem.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 · 보스 · 몹 문서와 한섭 · 영문 게임 데이터(기술 · 몹 · 상태 · 열쇠 이름)를 대조해 씀 · 부인의 청지기 · 별궁의 경비원은 일반 난이도 몹 번호로 고름 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리 · 경비원 · 하녀 위치 · 순간이동 방향은 예시 · 시전 방해 · 기절 담당(예: T1 · D1 · D2)은 예시 · 확인 못 함: 광대 · 집사장 전투가 있는 층과 방 · 유혹이 걸리는 인원 수'
  });
})();
