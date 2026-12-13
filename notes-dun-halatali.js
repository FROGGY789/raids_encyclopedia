/* notes-dun-halatali.js — 할라탈리 수련장 (4인 던전 · 일반)
 * 열쇠 dun-halatali · 페이즈 dha1~dha4 · lv 20 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 · 보스 문서) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 지명)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-halatali */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, stack, chain } = H;

  // ── 도우미 ──
  const RN = ['T1', 'H1', 'D1', 'D2'];
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const CN = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const add = (a, b) => [+(a[0] + b[0]).toFixed(1), +(a[1] + b[1]).toFixed(1)];

  // ── 보스 · 몹 ──
  const FM = '화염갈기', GV = '우레의 기브르', PP = '땅굴 독뿔도마뱀', RB = '난폭부리', TG = '짐승투사 탕가타', WI = '불 정령';
  const BC = { [FM]: '#c0602a', [GV]: '#4a6ab0', [PP]: '#6a8a4a', [RB]: '#9a7a4a', [TG]: '#8a4a3a', [WI]: '#f08a30', '횃불': '#7a6a55', '보물상자': '#b08a3a' };
  const BXY = [0, -10];
  const BOSS = (n, o = {}) => B(n, BXY, BC[n], Object.assign({ r: 14 }, o));
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);
  const AT = (deg, d) => add(BXY, P(deg, d));   // 보스 기준 자리

  // 기본 자리 + 탱커 강공격 + 원형 장판(예: H1 · D2 쪽) 카드
  const basic = (boss, buster, circle, h) => ({
    h, cast: circle,
    cap: `${buster} = T1 방어 기술 + H1 체력 관리 · ${circle} = 원형 범위 → 장판 밖으로`,
    d: [BOSS(boss), ZC([0, 34], 20, 3, 'warn', 3), ZC([0, 34], 20, 4, 'bad', 4, { dl: 0.5 })],
    start: ENTRY,
    steps: [
      `[${boss}] 기본 자리: T1이 보스를 잡고 정면에 서고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`,
      `[${buster}] T1 대상 강공격: T1은 방어 기술로 피해를 낮추고, H1은 T1 체력을 관리합니다.`,
      `[${circle} 전조] 시전이 보이면: 원형 범위 장판이 그려집니다(예: H1 · D2 쪽).`,
      `[${circle}] 장판 밖으로: 장판 안에 있는 사람은 밖으로 이동합니다.`
    ],
    seq: [
      { s: '기본 자리', mv: HOME, tg: { T1: boss, D1: boss, D2: boss } },
      { s: '탱커 강공격', cast: buster, by: boss, mk: ['T1'], mkc: '#d24545' },
      { s: '원 예고', cast: circle, by: boss, mk: [] },
      { s: '장판 밖으로', mv: { H1: [-38, 34], D2: [38, 34] } }
    ],
    seqMap: [1, 2, 3, 4],
    kp: [`${buster} = 방어 기술`, `${circle} = 장판 밖으로`] });

  // 흐름불: 첫 번째 = 동서남북 · 두 번째 = 그 사이(그림 예시)
  const CARD4 = [0, 90, 180, 270], DIAG4 = [45, 135, 225, 315];
  const FIRST = (sq, k, gq) => CARD4.map(a => CN(BXY, a, 50, 100, sq, k, gq));
  const SECOND = (sq, k, gq) => DIAG4.map(a => CN(BXY, a, 50, 100, sq, k, gq));

  // 수면 방뢰: 웅덩이 전체(보라) · 가장자리 흙 경사면
  const POOL = '#9b59d0';

  H.add({
    key: 'dun-halatali', raid: '할라탈리 수련장', names: ['할라탈리 수련장'], en: ['halatali'], lv: 20,
    RN, BC,
    ov: { title: '한눈에 보는 할라탈리 수련장', one: '옛 투기장 훈련 시설이었던 동굴 던전. 화염갈기 → 우레의 기브르 → 짐승투사 탕가타 순서이고, 땅굴 독뿔도마뱀은 선택 보스입니다.',
      lines: ['첫 보스는 남쪽 **권투 훈련장**', '**쇠사슬 도르래 5개**를 모두 당겨야 **검투 훈련장**으로: 도르래에서는 번개 정령 3마리 · 자폭하는 가스 봄 · 보물상자 중 하나', '선택 보스 땅굴 독뿔도마뱀은 진행에 필요 없어 보통 건너뜀'],
      text: '입장: 동부 다날란 (X:14.7, Y:30.2) · 퀘스트 「할라탈리 수련장으로의 초대」 완료 후. 흐름불은 첫 번째 부채꼴이 터진 자리로, 수면 방뢰는 가장자리 흙 경사면으로 피합니다.',
      flow: [['화염갈기', '흐름불 = 터진 자리로', '파이라 = 장판 밖', '#c0602a'], ['우레의 기브르', '수면 방뢰 = 흙 경사면', '대방전 = 장판 밖', '#4a6ab0'], ['땅굴 독뿔도마뱀 (선택)', '보물상자 = 등장 조건', '보통 건너뜀', '#6a8a4a'], ['짐승투사 탕가타', '불 정령 = 닿기 전에 처치', '평지 내리치기 = 원 → 안으로', '#8a4a3a']] },
    PH: chain([
      /* ---------------- 화염갈기 ---------------- */
      { id: 'dha1', name: '준비 · 화염갈기', color: '#c0602a',
        wake: '첫 보스는 남쪽 권투 훈련장의 화염갈기. 4방향 부채꼴(흐름불)을 두 번 연속으로 씁니다.',
        cards: [
          basic(FM, '덩이불', '파이라', '준비 · 4인 기본 자리 · 덩이불 = 탱커 강공격 · 파이라 = 원 장판'),

          { h: '흐름불 = 4방향 부채꼴 2연속 → 첫 번째가 터진 자리로', cast: '흐름불',
            cap: '동서남북 4방향 부채꼴을 두 번 연속 · 첫 번째 부채꼴이 터진 자리로 들어가 두 번째를 피함',
            d: [BOSS(FM), ...FIRST(1, 'warn', 1), ...FIRST(2, 'bad', 2), ...SECOND(2, 'warn', 3), ...SECOND(4, 'bad', 4)],
            start: HOME,
            steps: [
              '[흐름불 전조] 시전이 보이면: 동서남북 4방향 부채꼴이 옵니다. 부채꼴 사이에 섭니다.',
              '[흐름불] 첫 번째 부채꼴이 터집니다: 바로 이어서 두 번째가 옵니다.',
              '[흐름불 대비] 자리 옮기기: 첫 번째 부채꼴이 터진 자리로 들어갑니다.',
              '[흐름불] 두 번째 부채꼴: 터진 자리에 들어가 있으면 피할 수 있습니다.'
            ],
            seq: [
              { s: '부채꼴 사이', cast: '흐름불', by: FM, mv: { T1: AT(315, 34), D1: AT(45, 34), D2: AT(135, 40), H1: AT(225, 40) } },
              { s: '첫 번째 터짐', face: 0 },
              { s: '터진 자리로', mv: { T1: AT(0, 34), D1: AT(90, 34), D2: AT(180, 40), H1: AT(270, 40) } },
              { s: '두 번째 터짐', cast: '흐름불', by: FM }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['흐름불 = 두 번 연속', '첫 번째가 터진 자리로'] }
        ] },

      /* ---------------- 우레의 기브르 ---------------- */
      { id: 'dha2', name: '우레의 기브르', color: '#4a6ab0',
        wake: '쇠사슬 도르래 5개를 모두 당기면 열리는 검투 훈련장의 아래쪽 웅덩이에서 싸웁니다.',
        cards: [
          basic(GV, '번개 송곳니', '대방전', '번개 송곳니 = 탱커 강공격 · 대방전 = 원 장판'),

          { h: '수면 방뢰 = 웅덩이 전체 → 가장자리 흙 경사면으로', cast: '수면 방뢰',
            cap: '보스가 전기를 모으며 웅덩이 전체가 보라색으로 빛남 · 끝날 때까지 가장자리 흙 경사면으로 · 원거리 인원은 경사면에서도 공격 가능',
            d: [BOSS(GV), ZC([0, 0], 78, 1, 'warn', 2, { c: POOL }), ZC([0, 0], 78, 3, 'bad', 3, { c: POOL }),
              DN([0, 0], 82, 100, 2, 'safe'), { t: '흙 경사면', xy: [0, 92], sq: 2 }],
            start: HOME,
            steps: [
              '[수면 방뢰 전조] 보스가 전기를 모읍니다: 웅덩이 전체가 보라색으로 빛납니다.',
              '[흙 경사면] 물러나기: 공격이 끝날 때까지 전장 가장자리의 흙 경사면으로 물러납니다.',
              '[수면 방뢰] 웅덩이 전체 공격: H1 · D2처럼 원거리 인원은 경사면에서도 공격할 수 있습니다.',
              '[기본 자리] 돌아가기: 공격이 끝나면 다시 웅덩이 안으로 들어가 공격합니다.'
            ],
            seq: [
              { s: '웅덩이 빛남', cast: '수면 방뢰', by: GV },
              { s: '경사면으로', mv: { T1: P(0, 90), D1: P(60, 90), D2: P(150, 90), H1: P(210, 90) } },
              { s: '웅덩이 공격', tg: { T1: '', D1: '', D2: GV } },
              { s: '다시 안으로', mv: HOME, tg: { T1: GV, D1: GV, D2: GV } }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['수면 방뢰 = 흙 경사면으로', '원거리는 경사면에서 공격'] }
        ] },

      /* ---------------- 땅굴 독뿔도마뱀 (선택) ---------------- */
      { id: 'dha3', name: '땅굴 독뿔도마뱀 (선택)', color: '#6a8a4a',
        wake: '원형 석조 공간 중앙의 보물상자에 다가가면 나오는 선택 보스입니다. 진행에 필요 없어 보통 건너뜁니다.',
        cards: [
          { h: '선택 보스 · 보물상자에 다가가면 등장 → 보통 건너뜀', cast: '',
            cap: '원형 석조 공간 중앙의 보물상자에 다가가면 난폭부리와 함께 등장 · 진행에 필요 없음',
            d: [B('보물상자', [0, -10], BC['보물상자'], { r: 10 }), B(PP, [-26, -40], BC[PP], { r: 14, sq: 2 }), B(RB, [26, -40], BC[RB], { r: 10, sq: 2 })],
            start: ENTRY,
            steps: [
              '[보물상자] 등장 조건: 원형 석조 공간 중앙의 보물상자에 다가가면 선택 보스가 나옵니다.',
              '[땅굴 독뿔도마뱀] 난폭부리와 함께 등장: 진행에 필요 없는 선택 보스입니다.',
              '[건너뛰기] 보통은: 보물상자에 다가가지 않고 지나갑니다.'
            ],
            seq: [
              { s: '보물상자', mv: stack([0, 22], RN, 0.8) },
              { s: '등장', face: 180 },
              { s: '지나가기', mv: stack([0, 60], RN, 0.8) }
            ],
            seqMap: [1, 2, 3],
            kp: ['보물상자 = 선택 보스', '보통 건너뜀'] }
        ] },

      /* ---------------- 짐승투사 탕가타 ---------------- */
      { id: 'dha4', name: '짐승투사 탕가타', color: '#8a4a3a',
        wake: '최종 보스. 체력 약 80% · 약 60%에서 무적 방어막과 불 정령, 그 밖에 원 → 도넛 2개(평지 내리치기)를 씁니다.',
        cards: [
          basic(TG, '뼈대 꺾기', '소방용수', '뼈대 꺾기 = 탱커 강공격 · 소방용수 = 원 장판'),

          { h: '불 정령의 수호 = 무적 방어막 → 불 정령을 보스에 닿기 전에 처치 (80% · 60%)', cast: '불 정령의 수호',
            cap: '보스가 무적 화염 방어막 · 횃불 2개에서 불 정령이 나와 보스에게 다가감 · 닿으면 방 전체 범위 공격으로 폭발 · 불 정령을 처치해 방어막 해제',
            d: [BOSS(TG), B('횃불', P(300, 86), BC['횃불'], { r: 10, sq: 1 }), B('횃불#2', P(60, 86), BC['횃불'], { r: 10, sq: 1, nl: 1 }),
              ZC(BXY, 20, 1, 'buf', 3, { c: '#f08a30' }), ZC(BXY, 20, 4, 'buf', 6, { c: '#f08a30' }),
              B(WI, P(300, 72), BC[WI], { r: 10, sq: 1, gq: 3 }), B(WI + '#2', P(60, 72), BC[WI], { r: 10, sq: 1, gq: 3, nl: 1 }),
              B(WI + '#3', P(300, 72), BC[WI], { r: 10, sq: 4, gq: 6, nl: 1 }), B(WI + '#4', P(60, 72), BC[WI], { r: 10, sq: 4, gq: 6, nl: 1 })],
            start: HOME,
            steps: [
              '[불 정령의 수호] 체력 약 80%: 보스가 무적 화염 방어막을 두르고, 횃불 2개에서 불 정령이 나타납니다.',
              '[불 정령] 공격: 보스에게 다가오는 불 정령을 닿기 전에 처리합니다(예: D1 동쪽 · D2 서쪽). 닿으면 방 전체 범위 공격으로 폭발합니다.',
              '[불 정령] 처치: 불 정령이 쓰러지면 방어막이 풀리고 다시 보스를 공격합니다.',
              '[불 정령의 수호] 체력 약 60%: 한 번 더 방어막을 두르고 불 정령이 나타납니다.',
              '[불 정령] 공격: 같은 방법으로 보스에게 닿기 전에 처리합니다.',
              '[불 정령] 처치: 방어막이 풀리면 다시 보스를 공격합니다.'
            ],
            seq: [
              { s: '방어막 · 불 정령', cast: '불 정령의 수호', by: TG },
              { s: '닿기 전에', mv: { D1: P(60, 40), D2: P(300, 40) }, bm: { [WI]: P(300, 54), [WI + '#2']: P(60, 54) }, tg: { D1: WI + '#2', D2: WI } },
              { s: '불 정령 처치', mv: { D1: HOME.D1, D2: HOME.D2 }, mvAfter: true, tg: { D1: TG, D2: TG } },
              { s: '다시 방어막', cast: '불 정령의 수호', by: TG },
              { s: '닿기 전에', mv: { D1: P(60, 40), D2: P(300, 40) }, bm: { [WI + '#3']: P(300, 54), [WI + '#4']: P(60, 54) }, tg: { D1: WI + '#4', D2: WI + '#3' } },
              { s: '불 정령 처치', mv: { D1: HOME.D1, D2: HOME.D2 }, mvAfter: true, tg: { D1: TG, D2: TG } }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            fx: [['e', '무적 화염 방어막', '짐승투사 탕가타', '체력 약 80% · 약 60%', '불 정령 처치']],
            kp: ['불 정령 = 보스에 닿기 전에 처치', '80% · 60% 두 번'] },

          { h: '평지 내리치기 = 원 → 도넛 2개 · 원이 터지면 그 안으로', cast: '평지 내리치기',
            cap: '원형 범위 뒤에 동심원 도넛 범위 2개가 이어지는 다단계 범위 · 처음에는 원 밖 → 원이 터지면 안으로',
            d: [BOSS(TG), ZC(BXY, 24, 1, 'warn', 1), ZC(BXY, 24, 2, 'bad', 2), DN(BXY, 24, 48, 4, 'bad', 4), DN(BXY, 48, 72, 5, 'bad', 5)],
            start: HOME,
            steps: [
              '[평지 내리치기 전조] 시전이 보이면: 원형 범위 뒤에 동심원 도넛 2개가 이어집니다. 처음에는 원 밖에 섭니다.',
              '[평지 내리치기] 원이 터집니다: 원 밖에 있으면 맞지 않습니다.',
              '[평지 내리치기 대비] 원이 터진 자리로: 바로 원 안으로 들어갑니다.',
              '[평지 내리치기] 첫 번째 도넛: 원 안에 있으면 맞지 않습니다.',
              '[평지 내리치기] 두 번째 도넛: 끝날 때까지 원 안에 머무릅니다.'
            ],
            seq: [
              { s: '원 밖에', cast: '평지 내리치기', by: TG, mv: { T1: AT(0, 30), D1: AT(90, 30), H1: AT(225, 32), D2: AT(135, 32) } },
              { s: '원 터짐', face: 0 },
              { s: '원 안으로', mv: { T1: AT(0, 19), D1: AT(90, 19), H1: AT(225, 19), D2: AT(135, 19) } },
              { s: '첫 번째 도넛', cast: '평지 내리치기', by: TG },
              { s: '두 번째 도넛', face: 0, dur: 1.5 }
            ],
            seqMap: [1, 2, 3, 4, 5],
            kp: ['원 밖 → 원이 터지면 안으로', '도넛 2개 끝까지 안에'] }
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/Halatali'],
      ['공개 위키 · 보스 문서 (화염갈기)', 'https://ffxiv.consolegameswiki.com/wiki/Firemane'],
      ['공개 위키 · 보스 문서 (우레의 기브르)', 'https://ffxiv.consolegameswiki.com/wiki/Thunderclap_Guivre'],
      ['공개 위키 · 보스 문서 (짐승투사 탕가타)', 'https://ffxiv.consolegameswiki.com/wiki/Tangata'],
      ['공개 위키 · 보스 문서 (땅굴 독뿔도마뱀)', 'https://ffxiv.consolegameswiki.com/wiki/Pit_Peiste'],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 물건 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/EObjName.csv'],
      ['게임 데이터 · 한글 지명', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/PlaceName.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 · 보스 문서와 한섭 · 영문 게임 데이터(기술 · 몹 · 지명 이름)를 대조해 씀 · 보스 순서와 훈련장 이름은 보스 번호 순서로 맞춤 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리 · 장판 위치는 예시 · 두 번째 흐름불 방향 · 평지 내리치기 중심 · 원 크기는 그림 예시 · 확인 못 함: 땅굴 독뿔도마뱀의 기술(자료 없음) · 불 정령의 게임 데이터 이름(안내 메시지 표현을 씀) · 탕가타의 방 이름'
  });
})();
