/* notes-dun-copperbell.js — 구리종 광산 (4인 던전 · 일반)
 * 열쇠 dun-copperbell · 페이즈 dcb1~dcb3 · lv 17 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 · 보스 문서) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 지명)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-copperbell */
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
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const shift = (pos, d) => Object.fromEntries(Object.entries(pos).map(([r, v]) => [r, add(v, d)]));
  const dirTo = (a, b) => Math.round((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + 360) % 360);

  // ── 보스 · 몹 ──
  const KO = '분노의 코토스', IRE = '분노한 고름', DRIP = '고름방울', GY = '힘센팔뚝 귀게스';
  const BC = { [KO]: '#8a6a4a', [IRE]: '#8a9a3a', [DRIP]: '#a0b04a', [GY]: '#7a5a3a', '바위': '#8a8070' };
  const BXY = [0, -10];
  const BOSS = (n, xy = BXY, o = {}) => B(n, xy, BC[n], Object.assign({ r: 14 }, o));
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);

  // 우람한 후려치기(무작위 대상 부채꼴) 카드 — bxy = 보스 자리 · rock = 내던지기 줄을 붙일지
  const colossal = (boss, bxy, rock) => {
    const dv = [bxy[0] - BXY[0], bxy[1] - BXY[1]], hm = shift(HOME, dv), out = { H1: add([-40, 20], dv), D1: add([30, -14], dv) };
    const d = [BOSS(boss, bxy, boss === GY ? { r: 16 } : {}), CN(bxy, dirTo(bxy, hm.D2), 90, 70, 1, 'warn', 1, { aim: 'D2' }), CN(bxy, dirTo(bxy, hm.D2), 90, 70, 2, 'bad', 2, { aim: 'D2', dl: 0.5 })];
    const steps = [
      '[우람한 후려치기 전조] 시전이 보이면: 무작위 파티원(예: D2)을 향해 큰 부채꼴 범위가 옵니다.',
      '[우람한 후려치기] 대상 외 인원: H1 · D1은 부채꼴 밖으로 피합니다.'
    ];
    const seq = [
      { s: '부채꼴 예고', cast: '우람한 후려치기', by: boss, mk: ['D2'], mkc: '#d24545' },
      { s: '부채꼴 밖으로', mv: out, mk: [] }
    ];
    if (rock) {
      d.push(B('바위', add(out.H1, [6, -4]), BC['바위'], { r: 8, sq: 3, gq: 3, out: 'fade' }));
      steps.push('[내던지기] 무작위 파티원(예: H1)에게 바위: 중간 정도의 피해를 받으면 H1이 회복합니다.');
      seq.push({ s: '바위 던지기', cast: '내던지기', by: boss });
    }
    steps.push('[기본 자리] 돌아가기: 피한 뒤 제자리에서 다시 공격합니다.');
    seq.push({ s: '제자리로', mv: { H1: hm.H1, D1: hm.D1 } });
    return { d, start: hm, steps, seq, seqMap: seq.map((_, i) => i + 1) };
  };

  // 달려들기: 착지 세 곳(마지막은 원래 자리) · 가장자리 안전지대
  const L = [P(120, 55), P(240, 55), BXY];
  const SAFE = stack([0, 84], RN, 0.8);
  // 거대한 내려치기: 중앙 원 + 외곽 5곳
  const C0 = [0, 0], OUT5 = [0, 72, 144, 216, 288].map(a => P(a, 70));

  H.add({
    key: 'dun-copperbell', raid: '구리종 광산', names: ['구리종 광산'], en: ['copperbell mines'], lv: 17,
    RN, BC,
    ov: { title: '한눈에 보는 구리종 광산', one: '거인족 헤카톤이 풀려난 폐광산 던전. 분노의 코토스 → 분노한 고름 → 힘센팔뚝 귀게스 순서입니다.',
      lines: ['길을 막은 잔해 = **6온즈 폭약 2개** → 화약 투입구 → 폭파장치', '**작은 열쇠**로 잠긴 문 · **승강기 레버**로 아래층', '몬스터는 원래 위치에서 멀리 끌려가면 적대가 풀림'],
      text: '입장: 서부 다날란 (X:27, Y:17) · 퀘스트 「구리종 광산에서 사라진 꿈」 완료 후. 코토스는 첫 승강기 뒤, 분노한 고름과 귀게스는 두 번째 승강기 뒤에서 만납니다.',
      flow: [['분노의 코토스', '달려들기 = 가장자리 안전지대', '우람한 후려치기 = 부채꼴 밖', '#8a6a4a'], ['분노한 고름', '단물 = 발밑 원 밖으로', '50% 분열 = 고름방울 원 피하기', '#8a9a3a'], ['힘센팔뚝 귀게스', '거대한 휘두르기 = 품 안으로', '거대한 내려치기 = 원 사이로', '#7a5a3a']] },
    PH: chain([
      /* ---------------- 분노의 코토스 ---------------- */
      { id: 'dcb1', name: '준비 · 분노의 코토스', color: '#8a6a4a',
        wake: '첫 승강기로 내려간 뒤 만나는 첫 보스. 탱커 강공격 · 점프 착지 원 · 무작위 부채꼴을 씁니다.',
        cards: [
          { h: '준비 · 4인 기본 자리 · 장대한 후려치기 = 탱커 강공격', cast: '장대한 후려치기',
            cap: '파티는 T1 · H1 · D1 · D2 넷 · 장대한 후려치기 = T1 방어 기술 + H1 체력 관리',
            d: [BOSS(KO)],
            start: ENTRY,
            steps: [
              '[분노의 코토스] 기본 자리: T1이 보스를 잡고 정면에 서고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.',
              '[장대한 후려치기] T1 대상 강공격: T1은 방어 기술로 피해를 낮추고, H1은 T1 체력을 관리합니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: KO, D1: KO, D2: KO } },
              { s: '탱커 강공격', cast: '장대한 후려치기', by: KO, mk: ['T1'], mkc: '#d24545' }
            ],
            seqMap: [1, 2],
            kp: ['T1 정면 · 나머지 옆과 뒤', '장대한 후려치기 = 방어 기술'] },

          { h: '달려들기 = 세 곳 착지 원 → 가장자리 작은 안전지대', cast: '달려들기',
            cap: '보스가 세 곳으로 뛰어오르고 착지 지점마다 큰 원형 범위 · 전장 가장자리의 작은 안전지대로',
            d: [BOSS(KO), ZC(L[0], 50, 1, 'warn', 2), ZC(L[1], 50, 1, 'warn', 3), ZC(L[2], 50, 1, 'warn', 4),
              ZC(L[0], 50, 3, 'bad', 3), ZC(L[1], 50, 4, 'bad', 4), ZC(L[2], 50, 5, 'bad', 5)],
            start: HOME,
            steps: [
              '[달려들기 전조] 시전이 보이면: 보스가 세 곳으로 뛰어오르고, 착지 지점마다 큰 원형 범위가 나타납니다.',
              '[가장자리 안전지대] 이동: 전장 가장자리의 작은 안전지대로 모두 이동합니다.',
              '[달려들기] 첫 번째 착지: 안전지대에서 기다립니다.',
              '[달려들기] 두 번째 착지: 계속 안전지대에 머무릅니다.',
              '[달려들기] 세 번째 착지: 마지막 원이 터질 때까지 움직이지 않습니다.',
              '[기본 자리] 다시 잡기: 원이 모두 사라지면 T1이 보스를 다시 잡습니다.'
            ],
            seq: [
              { s: '착지 원 예고', cast: '달려들기', by: KO },
              { s: '가장자리로', mv: SAFE },
              { s: '첫 번째 착지', bm: { [KO]: { to: L[0], leap: 1 } } },
              { s: '두 번째 착지', bm: { [KO]: { to: L[1], leap: 1 } } },
              { s: '세 번째 착지', bm: { [KO]: { to: L[2], leap: 1 } } },
              { s: '다시 잡기', mv: HOME, tg: { T1: KO, D1: KO, D2: KO } }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            kp: ['달려들기 = 가장자리 안전지대', '원이 다 사라질 때까지 기다리기'] },

          Object.assign({ h: '우람한 후려치기 = 무작위 대상 부채꼴 · 내던지기 = 바위', cast: '우람한 후려치기',
            cap: '무작위 파티원을 향한 큰 부채꼴 · 대상 외 인원은 밖으로 · 내던지기 = 무작위 파티원에게 바위(중간 피해)',
            kp: ['부채꼴 = 대상 말고는 밖으로', '내던지기 = H1이 회복'] }, colossal(KO, BXY, true))
        ] },

      /* ---------------- 분노한 고름 ---------------- */
      { id: 'dcb2', name: '분노한 고름', color: '#8a9a3a',
        wake: '두 번째 승강기로 내려간 뒤 만나는 보스. 발밑 원(단물)을 피하고, 체력 50% 이후 고름방울로 분열합니다.',
        cards: [
          { h: '액체 뿌리기 = 탱커 강공격 · 단물 = 모두 발밑 원 → 밖으로', cast: '단물',
            cap: '액체 뿌리기 = T1 방어 기술 + H1 체력 관리 · 단물 = 모든 파티원 발밑 원형 범위',
            d: [BOSS(IRE), ...Object.entries(HOME).flatMap(([r, xy]) => [ZC(xy, 11, 3, 'warn', 3), ZC(xy, 11, 4, 'bad', 4, { dl: 0.5 })])],
            start: ENTRY,
            steps: [
              '[분노한 고름] 기본 자리: T1이 보스를 잡고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.',
              '[액체 뿌리기] T1 대상 강공격: T1은 방어 기술로 피해를 낮추고, H1은 T1 체력을 관리합니다.',
              '[단물 전조] 시전이 보이면: 모든 파티원 발밑에 원형 범위가 생깁니다.',
              '[단물] 장판 밖으로: 각자 발밑 원에서 벗어납니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: IRE, D1: IRE, D2: IRE } },
              { s: '탱커 강공격', cast: '액체 뿌리기', by: IRE, mk: ['T1'], mkc: '#d24545' },
              { s: '발밑 원', cast: '단물', by: IRE, mk: [] },
              { s: '원 밖으로', mv: { T1: [-18, -36], D1: [34, 2], H1: [-32, 30], D2: [32, 30] } }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['단물 = 발밑 원 밖으로'] },

          { h: '체력 50% 이후 분열 → 고름방울 = 각자 원형 범위(산산조각)', cast: '산산조각',
            cap: '체력 50% 이후 여러 마리의 고름방울로 분열 · 고름방울은 각자 자기 중심 원형 범위 「산산조각」',
            d: [BOSS(IRE, BXY, { gq: 1, out: 'fade' }), B(DRIP, [-30, -24], BC[DRIP], { r: 10, sq: 1 }), B(DRIP + '#2', [30, -24], BC[DRIP], { r: 10, sq: 1, nl: 1 }), B(DRIP + '#3', [0, -56], BC[DRIP], { r: 10, sq: 1, nl: 1 }),
              ...[[-30, -24], [30, -24], [0, -56]].flatMap(xy => [ZC(xy, 22, 2, 'warn', 2), ZC(xy, 22, 3, 'bad', 3, { dl: 0.5 })])],
            start: HOME,
            steps: [
              '[분열] 체력 50% 이후: 보스가 여러 마리의 고름방울로 나뉩니다.',
              '[산산조각 전조] 시전이 보이면: 고름방울이 각자 자기 중심 원형 범위를 준비합니다.',
              '[산산조각] 원 밖으로: T1도 고름방울의 원형 범위 밖으로 피합니다.',
              '[고름방울] 공격: 원이 사라지면 D1 · D2가 고름방울을 공격합니다.'
            ],
            seq: [
              { s: '분열', mv: HOME },
              { s: '원 예고', cast: '산산조각', by: DRIP },
              { s: '원 밖으로', mv: { T1: [0, 12] } },
              { s: '고름방울 공격', tg: { T1: DRIP + '#3', D1: DRIP + '#2', D2: DRIP } }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['분열 = 고름방울마다 원', '원 밖에서 기다렸다 공격'] }
        ] },

      /* ---------------- 힘센팔뚝 귀게스 ---------------- */
      { id: 'dcb3', name: '힘센팔뚝 귀게스', color: '#7a5a3a',
        wake: '최종 보스. 도넛(거대한 휘두르기)은 품 안으로, 중앙 + 외곽 원(거대한 내려치기)은 그 사이로 피합니다.',
        cards: [
          { h: '장대한 후려치기 · 거대한 휘두르기 = 거대한 도넛 → 보스 품 안으로', cast: '거대한 휘두르기',
            cap: '보스 중심의 거대한 도넛 범위 · 보스 히트박스 안쪽으로 붙어 피함',
            d: [BOSS(GY, BXY, { r: 16 }), DN(BXY, 26, 100, 3, 'warn', 3), DN(BXY, 26, 100, 4, 'bad', 4, { dl: 0.5 })],
            start: ENTRY,
            steps: [
              '[힘센팔뚝 귀게스] 기본 자리: T1이 보스를 잡고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.',
              '[장대한 후려치기] T1 대상 강공격: T1은 방어 기술로 피해를 낮추고, H1은 T1 체력을 관리합니다.',
              '[거대한 휘두르기 전조] 시전이 보이면: 곧 보스 중심의 거대한 도넛 범위가 옵니다.',
              '[거대한 휘두르기] 보스 품 안으로: 히트박스 안쪽으로 바짝 붙어 피합니다.',
              '[기본 자리] 돌아가기: 도넛이 사라지면 제자리로 돌아갑니다.'
            ],
            seq: [
              { s: '기본 자리', mv: HOME, tg: { T1: GY, D1: GY, D2: GY } },
              { s: '탱커 강공격', cast: '장대한 후려치기', by: GY, mk: ['T1'], mkc: '#d24545' },
              { s: '도넛 예고', cast: '거대한 휘두르기', by: GY, mk: [] },
              { s: '품 안으로', mv: { T1: [0, -31], D1: [15, 4], H1: [-15, 4], D2: [0, 11] } },
              { s: '제자리로', mv: HOME }
            ],
            seqMap: [1, 2, 3, 4, 5],
            kp: ['거대한 휘두르기 = 보스에 바짝'] },

          { h: '거대한 내려치기 = 중앙 원 + 외곽 5곳 원 → 범위 사이 안전지대', cast: '거대한 내려치기',
            cap: '보스가 중앙으로 이동해 중앙 원형 범위와 외곽 5곳 원형 범위 · 범위 사이의 안전지대로',
            d: [BOSS(GY, BXY, { r: 16 }), ZC(C0, 30, 1, 'warn', 2), ...OUT5.map(xy => ZC(xy, 22, 1, 'warn', 2)),
              ZC(C0, 30, 3, 'bad', 3), ...OUT5.map(xy => ZC(xy, 22, 3, 'bad', 3))],
            start: HOME,
            steps: [
              '[거대한 내려치기 전조] 보스가 중앙으로 이동합니다: 중앙 원과 외곽 5곳 원형 범위가 나타납니다.',
              '[안전지대] 이동: 범위 사이의 안전지대로 각자 들어갑니다.',
              '[거대한 내려치기] 범위가 터집니다: 사이에 서 있으면 피할 수 있습니다.'
            ],
            seq: [
              { s: '중앙으로', cast: '거대한 내려치기', by: GY, bm: { [GY]: C0 } },
              { s: '사이로', mv: { T1: P(324, 60), D1: P(36, 60), H1: P(252, 60), D2: P(108, 60) } },
              { s: '범위 터짐', face: 0 }
            ],
            seqMap: [1, 2, 3],
            kp: ['거대한 내려치기 = 원 사이 빈자리'] },

          Object.assign({ h: '우람한 후려치기 = 무작위 대상 부채꼴 → 대상 외 인원은 밖으로', cast: '우람한 후려치기',
            cap: '무작위 파티원을 향한 큰 부채꼴 · 대상 외 인원은 부채꼴 밖으로',
            kp: ['부채꼴 = 대상 말고는 밖으로'] }, colossal(GY, C0, false))
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/Copperbell_Mines'],
      ['공개 위키 · 보스 문서 (분노의 코토스)', 'https://ffxiv.consolegameswiki.com/wiki/Kottos'],
      ['공개 위키 · 보스 문서 (분노한 고름)', 'https://ffxiv.consolegameswiki.com/wiki/Ichorous_Ire'],
      ['공개 위키 · 보스 문서 (힘센팔뚝 귀게스)', 'https://ffxiv.consolegameswiki.com/wiki/Gyges_the_Great'],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 아이템 · 물건 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/EventItem.csv'],
      ['게임 데이터 · 한글 지명', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/PlaceName.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 · 보스 문서와 한섭 · 영문 게임 데이터(기술 · 몹 · 지명 이름)를 대조해 씀 · 내던지기 · 산산조각의 한글 이름은 보스별 기술 번호 묶음으로 고름 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리 · 착지 지점 · 외곽 원 위치는 예시 · 확인 못 함: 고름방울의 수 · 단물 원이 사람을 따라오는지 · 달려들기 착지 순서'
  });
})();
