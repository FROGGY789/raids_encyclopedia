/* notes-dun-totorak.js — 토토라크 감옥 (4인 던전 · 일반)
 * 열쇠 dun-totorak · 페이즈 dtk1~dtk3 · lv 24 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 · 보스 문서) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 지명)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-totorak */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, stack, chain } = H;

  // ── 도우미 ──
  const RN = ['T1', 'H1', 'D1', 'D2'];
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const BD = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const add = (a, b) => [+(a[0] + b[0]).toFixed(1), +(a[1] + b[1]).toFixed(1)];
  const dirTo = (a, b) => Math.round((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + 360) % 360);
  const reach = (a, b, len) => add(a, P(dirTo(a, b), len));   // a 에서 b 쪽으로 len 만큼

  // ── 보스 · 몹 ──
  const CO = '아홉꼬리 커얼', WW = '간수의 채찍', GR = '그라피아스', TAIL = '그라피아스의 독꼬리', MITE = '반려거미전갈', POD = '코츄 고치';
  const BC = { [CO]: '#6a5aa0', [WW]: '#8a6a4a', [GR]: '#5a4a6a', [TAIL]: '#5a9a3a', [MITE]: '#7a6a5a', [POD]: '#c0b08a' };
  const BXY = [0, -10];
  const BOSS = (n, o = {}) => B(n, BXY, BC[n], Object.assign({ r: 14 }, o));
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);
  const POISON = '#3fa040';

  // 아홉꼬리 커얼: 기본 자리 + 산성 안개(전원 독) 카드 — whips = 간수의 채찍을 같이 그릴지
  const coeurl = (whips, h) => {
    const W1 = [-30, -30], W2 = [30, -30];
    const d = [BOSS(CO)];
    const steps = [`[${CO}] 기본 자리: T1이 보스를 잡고 정면에 서고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`];
    const seq = [{ s: '기본 자리', mv: HOME, tg: { T1: CO, D1: CO, D2: CO } }];
    if (whips) {
      d.push(B(WW, W1, BC[WW], { r: 9, sq: 2, gq: 4 }), B(WW + '#2', W2, BC[WW], { r: 9, sq: 2, gq: 4, nl: 1 }));
      steps.push(`[${WW}] 2마리 함께 등장: 보스와 함께 나타나는 간수의 채찍 2마리도 처리합니다.`);
      seq.push({ s: '간수의 채찍 2마리', tg: { T1: CO, D1: WW, D2: WW } });
    }
    steps.push('[산성 안개] 주변 파티원 전원에게 독: 피할 수 없으므로 H1은 독 피해를 생각해 회복합니다.');
    seq.push({ s: '전원 독', cast: '산성 안개', by: CO, mk: RN, mkc: POISON });
    if (whips) {
      steps.push(`[${WW}] 처치: 간수의 채찍이 쓰러지면 다시 보스를 공격합니다.`);
      seq.push({ s: '보스로', mk: [], tg: { D1: CO, D2: CO } });
    }
    return { h, cast: '산성 안개', cap: '산성 안개 = 주변 파티원 전원에게 독 · H1은 독 피해를 생각해 회복' + (whips ? ' · 간수의 채찍 2마리 함께 등장' : ''),
      d, start: ENTRY, steps, seq, seqMap: seq.map((_, i) => i + 1),
      fx: [['d', '독', '파티 전원', '산성 안개', '회복으로 버팀']],
      kp: whips ? ['간수의 채찍 2마리도 처리', '산성 안개 = H1 회복'] : ['산성 안개 = 전원 독', 'H1 회복'] };
  };

  // 그라피아스 전투 자리: 꼬리는 서쪽에 떨어짐(그림 예시)
  const TXY = [-46, 0];
  const MITES = [[-24, -40], [24, -40], [-30, 16], [30, 16]];
  const LINE_B = reach(BXY, HOME.D2, 100);

  H.add({
    key: 'dun-totorak', raid: '토토라크 감옥', names: ['토토라크 감옥'], en: ['the thousand maws of toto-rak'], lv: 24,
    RN, BC,
    ov: { title: '한눈에 보는 토토라크 감옥', one: '옛 감옥이 마물 소굴이 된 지하 던전. 아홉꼬리 커얼을 두 번 만나고, 최종 보스는 그라피아스입니다.',
      lines: ['**벌거벗은 자의 방**과 **어리석은 자의 방**의 마도 단말을 작동하고 **고문의 방** 문을 열어 진행', '아홉꼬리 커얼은 두 번 등장: 두 번째는 간수의 채찍 2마리와 함께', '그라피아스는 체력 50%에서 **꼬리가 분리**: 꼬리를 처치하면 보스가 받는 피해량 증가'],
      text: '입장: 검은장막 숲 남부삼림 (X:19, Y:18) · 퀘스트 「지옥 밑바닥에서 들리는 목소리」 완료 후. 산성 안개는 피할 수 없는 전원 독이라 힐러가 회복하고, 그라피아스의 코츄 고치와 독 웅덩이에서는 떨어집니다.',
      flow: [['아홉꼬리 커얼', '산성 안개 = 전원 독', 'H1 회복', '#6a5aa0'], ['아홉꼬리 커얼 (두 번째)', '간수의 채찍 2마리', '산성 안개 = 전원 독', '#8a6a4a'], ['그라피아스', '코츄 고치 = 떨어지기', '50% 꼬리 = 처치 · 독 웅덩이 = 밖으로', '#5a4a6a']] },
    PH: chain([
      /* ---------------- 아홉꼬리 커얼 ---------------- */
      { id: 'dtk1', name: '준비 · 아홉꼬리 커얼', color: '#6a5aa0',
        wake: '중간 보스 아홉꼬리 커얼은 두 번 등장합니다. 첫 번째는 혼자, 산성 안개로 파티 전체에 독을 겁니다.',
        cards: [
          coeurl(false, '준비 · 4인 기본 자리 · 산성 안개 = 파티 전원 독 → H1 회복')
        ] },

      /* ---------------- 아홉꼬리 커얼 (두 번째) ---------------- */
      { id: 'dtk2', name: '아홉꼬리 커얼 (두 번째)', color: '#8a6a4a',
        wake: '두 번째 아홉꼬리 커얼은 간수의 채찍 2마리와 함께 나옵니다. 산성 안개는 똑같습니다.',
        cards: [
          coeurl(true, '두 번째 아홉꼬리 커얼 = 간수의 채찍 2마리 함께 · 산성 안개 = 전원 독')
        ] },

      /* ---------------- 그라피아스 ---------------- */
      { id: 'dtk3', name: '그라피아스', color: '#5a4a6a',
        wake: '최종 보스. 고치(끈끈이 거미줄)와 직선(명주실 장막)을 피하고, 체력 50%에서 떨어지는 꼬리를 처치합니다.',
        cards: [
          { h: '기본 자리 · 파멸 영역 = 보스 주변 즉시 원 · 명주실 장막 = 무작위 대상 직선', cast: '명주실 장막',
            cap: '파멸 영역 = 보스 주변 즉시 원형 범위(중간 정도 피해) → H1 회복 · 명주실 장막 = 무작위 파티원을 향한 직선 → 밖으로',
            d: [BOSS(GR, { r: 16 }), ZC(BXY, 28, 2, 'bad', 2),
              BD(BXY, LINE_B, 16, 3, 'warn', 3), BD(BXY, LINE_B, 16, 4, 'bad', 4, { dl: 0.5 })],
            start: ENTRY,
            steps: [
              `[${GR}] 기본 자리: T1이 보스를 잡고 정면에 서고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`,
              '[파멸 영역] 보스 주변 원형 범위: 시전 없이 즉시 들어와 가까이 있는 사람이 중간 정도의 피해를 받습니다. H1이 파티 체력을 관리합니다.',
              '[명주실 장막 전조] 무작위 파티원(예: D2)을 향해: 직선 범위 공격이 옵니다.',
              '[명주실 장막] 직선 밖으로: D2는 옆으로 비켜서 직선 범위를 피합니다.',
              '[기본 자리] 돌아가기: 피한 뒤 제자리에서 다시 공격합니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: GR, D1: GR, D2: GR } },
              { s: '보스 주변 즉시 원', face: 0 },
              { s: '직선 예고', cast: '명주실 장막', by: GR, mk: ['D2'], mkc: '#d24545' },
              { s: '옆으로 비키기', mv: { D2: [36, 30] }, mk: [] },
              { s: '제자리로', mv: { D2: HOME.D2 } }
            ],
            seqMap: [1, 2, 3, 4, 5],
            kp: ['파멸 영역 = H1 회복', '명주실 장막 = 직선 밖으로'] },

          { h: '끈끈이 거미줄 = 대상 자리에 코츄 고치 → 고치에서 떨어지기 (독액 살포)', cast: '끈끈이 거미줄',
            cap: '무작위 파티원에게 약한 피해 + 그 자리에 대상 지정이 불가능한 코츄 고치 · 잠시 후 독액 살포로 폭발(원형 범위 + 독) → 고치에서 떨어짐',
            d: [BOSS(GR, { r: 16 }), B(POD, HOME.H1, BC[POD], { r: 8, sq: 1, gq: 3, out: 'fade' }),
              ZC(HOME.H1, 26, 2, 'warn', 2, { c: POISON }), ZC(HOME.H1, 26, 3, 'bad', 3, { c: POISON })],
            start: HOME,
            steps: [
              '[끈끈이 거미줄] 무작위 파티원(예: H1): 약한 피해를 받고, 그 자리에 코츄 고치가 생깁니다.',
              `[${POD}] 대상 지정 불가: 공격할 수 없으므로 H1과 근처 인원은 고치에서 떨어집니다.`,
              '[독액 살포] 고치가 폭발합니다: 원형 범위 피해와 독이므로 범위 밖에서 기다립니다.',
              '[기본 자리] 돌아가기: 폭발이 끝나면 제자리로 돌아갑니다.'
            ],
            seq: [
              { s: '거미줄 · 고치', cast: '끈끈이 거미줄', by: GR, mk: ['H1'], mkc: '#d24545' },
              { s: '고치에서 떨어지기', mv: { H1: [-44, 8], D2: [36, 30] }, mk: [] },
              { s: '고치 폭발', cast: '독액 살포', by: POD },
              { s: '제자리로', mv: { H1: HOME.H1, D2: HOME.D2 } }
            ],
            seqMap: [1, 2, 3, 4],
            fx: [['d', '독', '폭발 범위 안', '독액 살포', '범위 밖에서 기다림']],
            kp: ['코츄 고치 = 공격 불가', '고치에서 떨어지기'] },

          { h: '체력 50% = 독꼬리 분리 + 반려거미전갈 4마리 → T1이 모으고 딜러는 꼬리', cast: '',
            cap: '체력 50%에서 그라피아스의 독꼬리가 분리되고 반려거미전갈 4마리 등장 · T1이 반려거미전갈을 모아 처리',
            d: [BOSS(GR, { r: 16 }), B(TAIL, TXY, BC[TAIL], { r: 10, sq: 1 }),
              ...MITES.map((xy, i) => B(MITE + (i ? '#' + (i + 1) : ''), xy, BC[MITE], Object.assign({ r: 7, sq: 1 }, i ? { nl: 1 } : {})))],
            start: HOME,
            steps: [
              '[체력 50%] 꼬리 분리: 그라피아스의 독꼬리가 떨어져 나오고, 반려거미전갈 4마리가 나타납니다.',
              `[${MITE}] 탱커가 모으기: T1이 반려거미전갈 4마리를 모아 처리합니다.`,
              `[${TAIL}] 공격: D1 · D2는 꼬리를 공격합니다(예: 서쪽).`
            ],
            seq: [
              { s: '꼬리 분리 · 쫄', face: 0 },
              { s: '쫄 모으기', mv: { T1: [0, -40] }, bm: { [MITE]: [-8, -48], [MITE + '#2']: [8, -48], [MITE + '#3']: [-6, -54], [MITE + '#4']: [6, -54] }, tg: { T1: MITE } },
              { s: '꼬리 공격', mv: { D1: [-30, -12], D2: [-30, 14] }, tg: { D1: TAIL, D2: TAIL } }
            ],
            seqMap: [1, 2, 3],
            kp: ['반려거미전갈 4마리 = T1이 모으기', '딜러는 꼬리'] },

          { h: '치명적 일격 = 녹색 독 웅덩이 → 밖으로 · 꼬리 처치 = 보스 받는 피해 증가 60초', cast: '치명적 일격',
            cap: '꼬리 분리 후 한 파티원 위치에 큰 녹색 독 웅덩이(안에 있으면 맹독) · 꼬리를 처치하면 치명적 일격이 사라지고 보스가 60초 동안 받는 피해량 증가',
            d: [BOSS(GR, { r: 16 }), B(TAIL, TXY, BC[TAIL], { r: 10, gq: 3 }),
              ZC([-30, 14], 22, 1, 'bad', 3, { c: POISON })],
            start: { T1: [0, -34], D1: [-30, -12], H1: HOME.H1, D2: [-30, 14] },
            steps: [
              '[치명적 일격] 한 파티원(예: D2) 위치에: 큰 녹색 독 웅덩이가 생깁니다.',
              '[독 웅덩이] 밖으로: 안에 있으면 맹독 지속 피해를 받으므로 D2는 바로 웅덩이에서 나와 꼬리를 계속 공격합니다.',
              `[${TAIL}] 처치: 꼬리가 쓰러지면 치명적 일격이 더 오지 않고, 보스가 60초 동안 받는 피해량이 늘어납니다.`,
              '[기본 자리] 보스 공격: 받는 피해량이 늘어난 60초 동안 다 함께 보스를 공격합니다.'
            ],
            seq: [
              { s: '독 웅덩이', cast: '치명적 일격', by: TAIL, mk: ['D2'], mkc: POISON },
              { s: '웅덩이 밖으로', mv: { D2: [-26, -30] }, mk: [], tg: { D1: TAIL, D2: TAIL } },
              { s: '꼬리 처치', tg: { D1: TAIL, D2: TAIL } },
              { s: '보스 공격', mv: { D1: HOME.D1, D2: HOME.D2 }, tg: { D1: GR, D2: GR } }
            ],
            seqMap: [1, 2, 3, 4],
            fx: [['d', '맹독', '웅덩이 안', '치명적 일격', '웅덩이 밖으로'], ['d', '받는 피해량 증가', GR, '독꼬리 처치 후 60초', '—']],
            kp: ['독 웅덩이 = 바로 밖으로', '꼬리 처치 = 치명적 일격 끝 · 보스 피해 증가'] }
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/The_Thousand_Maws_of_Toto-Rak'],
      ['공개 위키 · 보스 문서 (아홉꼬리 커얼)', "https://ffxiv.consolegameswiki.com/wiki/Coeurl_O'_Nine_Tails"],
      ['공개 위키 · 보스 문서 (그라피아스)', 'https://ffxiv.consolegameswiki.com/wiki/Graffias'],
      ['공개 위키 · 몹 문서 (그라피아스의 독꼬리)', "https://ffxiv.consolegameswiki.com/wiki/Graffias's_Tail"],
      ['공개 위키 · 몹 문서 (반려거미전갈)', 'https://ffxiv.consolegameswiki.com/wiki/Comesmite'],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 상태 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Status.csv'],
      ['게임 데이터 · 한글 지명', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/PlaceName.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 · 보스 문서와 한섭 · 영문 게임 데이터(기술 · 몹 · 지명 이름)를 대조해 씀 · 치명적 일격의 한글 이름은 그라피아스의 기술 번호 묶음으로 고름 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리 · 꼬리 · 쫄 · 웅덩이 위치와 범위 크기는 예시 · 확인 못 함: 두 아홉꼬리 커얼 전투의 장소 · 그라피아스가 고문의 방 안에 있는지 · 마도 전지(진행 개수)의 쓰임'
  });
})();
