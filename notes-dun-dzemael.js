/* notes-dun-dzemael.js — 제멜 요새 (4인 던전 · 일반)
 * 열쇠 dun-dzemael · 페이즈 ddz1~ddz3 · lv 44 · 파티 4명(T1 H1 D1 D2)
 * 자료: 공개 위키(던전 문서 · 7.4 기준) · 한섭 · 영문 게임 데이터 이름(기술 · 몹 · 상태)
 * 지형: 위치 데이터 없음 → 둥근 방 예시 배치 · 보스 북쪽 · 파티 남쪽 · 탱커 북쪽
 * 규칙서: docs/NEW-RAID.md · 체크리스트: GUIDE-RULES.md · 검사: node tools/guide-lint.js dun-dzemael */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, stack, chain } = H;

  // ── 도우미 ──
  const RN = ['T1', 'H1', 'D1', 'D2'];
  const B = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 12, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const CN = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const BD = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const add = (a, b) => [+(a[0] + b[0]).toFixed(1), +(a[1] + b[1]).toFixed(1)];
  const dirTo = (a, b) => Math.round((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + 360) % 360);
  const reach = (a, b, len) => add(a, P(dirTo(a, b), len));

  // ── 보스 · 몹 ──
  const AE = '꿰뚫어보는 눈알', TA = '타울러드', SL = '깊은 보이드의 노예', BA = '바트라알', CR = '편속성 크리스탈';
  const BC = { [AE]: '#8a4a6a', [TA]: '#7a5a4a', [SL]: '#5a4a7a', [BA]: '#6a3a5a', [CR]: '#b06ad0' };
  const BXY = [0, -10];
  const BOSS = (n, o = {}) => B(n, BXY, BC[n], Object.assign({ r: 14 }, o));
  const HOME = { T1: [0, -34], D1: [16, 8], H1: [-14, 34], D2: [14, 34] };
  const ENTRY = stack([0, 44], RN, 0.8);
  const RED = '#d24545', VOID = '#7a4ab0', AIM = '#e0b040';
  const homeLine = n => `[${n}] 기본 자리: T1이 보스를 잡고 정면에 서고, D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`;
  const homeScene = n => ({ s: '기본 자리', mv: HOME, tg: { T1: n, D1: n, D2: n } });

  // 보이드물질: 벽 쪽 3개 → 다른 벽 쪽 3개 → 가운데 1개 (그림 예시)
  const C0 = [0, 10];
  const WA = [0, 120, 240].map(a => add(C0, P(a, 62)));
  const WB = [60, 180, 300].map(a => add(C0, P(a, 62)));
  const MID = stack([0, 22], RN, 0.7);   // 보스 몸에 겹치지 않게 가운데 바로 남쪽
  const TO_A = { T1: add(WA[0], [0, 6]), D1: WA[1], H1: WA[2], D2: add(WA[1], [-10, -8]) };

  // 노예 소방용수 4개(그림 예시) · 흩어진 자리
  const SPREAD = { T1: [0, -36], D1: [40, -4], H1: [-36, 30], D2: [30, 40] };
  const AQ = [[0, -36], [40, -4], [-36, 30], [30, 40]];
  const AQOUT = { T1: [-20, -36], D1: [40, 18], H1: [-36, 52], D2: [52, 30] };

  // 바트라알 황폐화: 표식 대상이 바깥으로 빠져 직선이 파티를 향하지 않게
  const D2OUT = [62, -14], H1OUT = [-60, 12];

  H.add({
    key: 'dun-dzemael', raid: '제멜 요새', names: ['제멜 요새'], en: ['dzemael darkhold'], lv: 44,
    RN, BC,
    ov: { title: '한눈에 보는 제멜 요새', one: '커르다스의 요새 지하 던전. 꿰뚫어보는 눈알 → 타울러드 → 바트라알 순서입니다.',
      lines: ['7.4부터 파란 마도 단말기를 밟아 문을 여는 장치가 없어져 **문은 처음부터 열려 있음**', '첫 보스는 통로를 돌아다니지 않고 보스 방에서만 기다림 · 크리스탈 장막 장치도 없어짐', '최종 보스 앞의 방어막은 그 방의 적을 모두 처치하면 꺼짐'],
      text: '입장: 커르다스 중앙고지 (X:20, Y:28) · 퀘스트 「제멜 요새 조사」 완료 후. 바트라알의 황폐화는 대부분의 파티원이 한 번에 쓰러지므로 반드시 피하고, 크리스탈이 연결되면 바로 처치합니다.',
      flow: [['꿰뚫어보는 눈알', '보이드물질 = 가운데 → 첫 장판 뒤 벗어나기', '눈깜짝이 폭풍 = 정면 직선', '#8a4a6a'], ['타울러드', '노예 = 처치 불가 · 소방용수 피하기', '연속 타격 · 팔꿈치 찍기 = 정면', '#7a5a4a'], ['바트라알', '황폐화 = 반드시 피하기', '크리스탈 연결 = 즉시 처치', '#6a3a5a']] },
    PH: chain([
      /* ---------------- 꿰뚫어보는 눈알 ---------------- */
      { id: 'ddz1', name: '준비 · 꿰뚫어보는 눈알', color: '#8a4a6a',
        wake: '첫 보스. 7.4부터 보스 방에서만 기다립니다. 보이드물질은 순서대로 떨어지는 원 7개입니다.',
        cards: [
          { h: '준비 · 4인 기본 자리 · 눈깜짝이 폭풍 = 정면 직선 · 아이즈 온 미 = 전장 전체', cast: '눈깜짝이 폭풍',
            cap: '눈깜짝이 폭풍 = 전방 직선 범위 → 탱커 외 인원은 정면 피하기 · 아이즈 온 미 = 전장 전체 범위 → H1 회복',
            d: [BOSS(AE), BD(BXY, [0, -100], 18, 2, 'bad', 2)],
            start: ENTRY,
            steps: [
              homeLine(AE),
              '[눈깜짝이 폭풍] 전방 직선: 탱커 외 인원은 보스 정면을 피합니다.',
              '[아이즈 온 미] 전장 전체 범위 공격: H1이 피해를 회복합니다.'
            ],
            seq: [
              homeScene(AE),
              { s: '정면 직선', cast: '눈깜짝이 폭풍', by: AE },
              { s: '전장 전체', cast: '아이즈 온 미', by: AE, mk: RN, mkc: RED }
            ],
            seqMap: [1, 2, 3],
            kp: ['눈깜짝이 폭풍 = 정면 피하기', '아이즈 온 미 = H1 회복'] },

          { h: '보이드물질 = 벽 쪽 3개 → 벽 쪽 3개 → 가운데 1개 · 먼저 가운데로 → 첫 장판이 터진 뒤 벗어나기', cast: '보이드물질',
            cap: '원형 범위가 순서대로: 벽 쪽 3개 → 다시 벽 쪽 3개(가운데가 안전) → 가운데를 덮는 1개 · 먼저 가운데로 피하고 첫 장판이 터진 뒤 가운데에서 벗어남',
            d: [BOSS(AE), ...WA.map(xy => ZC(xy, 26, 1, 'warn', 1, { c: VOID })), ...WA.map(xy => ZC(xy, 26, 2, 'bad', 2, { c: VOID })),
              ...WB.map(xy => ZC(xy, 26, 2, 'warn', 2, { c: VOID })), ...WB.map(xy => ZC(xy, 26, 3, 'bad', 3, { c: VOID })),
              ZC(C0, 40, 3, 'warn', 3, { c: VOID }), ZC(C0, 40, 4, 'bad', 4, { c: VOID })],
            start: HOME,
            steps: [
              '[보이드물질] 벽 쪽에 원형 범위 3개: 먼저 가운데로 피합니다.',
              '[첫 장판] 터집니다: 이어서 다른 벽 쪽 3개가 오지만 가운데는 아직 안전합니다.',
              '[가운데에서 벗어나기] 첫 장판이 터진 자리로: 마지막 장판 1개가 가운데를 덮습니다.',
              '[마지막 장판] 가운데 1개: 가운데에서 벗어나 있으면 맞지 않습니다.'
            ],
            seq: [
              { s: '가운데로', cast: '보이드물질', by: AE, mv: MID },
              { s: '벽 쪽 3개 터짐', cast: '보이드물질', by: AE },
              { s: '터진 자리로', cast: '보이드물질', by: AE, mv: Object.assign({}, TO_A, { T1: [[-27, 0], [-27, -20], TO_A.T1] }) },
              { s: '가운데 터짐', mv: TO_A }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['먼저 가운데', '첫 장판이 터진 자리로'] }
        ] },

      /* ---------------- 타울러드 ---------------- */
      { id: 'ddz2', name: '타울러드', color: '#7a5a4a',
        wake: '정면 부채꼴이 두 가지입니다. 높은 단 위의 깊은 보이드의 노예는 처치할 수 없으니 기술을 피하며 보스에 집중합니다.',
        cards: [
          { h: '기본 자리 · 연속 타격 = 정면 부채꼴 · 팔꿈치 찍기 (체력 50% 이하) · 뼈대 꺾기', cast: '연속 타격',
            cap: '뼈대 꺾기 = 예고 없는 근접 공격(작은 피해) · 연속 타격 = 전방 부채꼴(큰 피해) · 팔꿈치 찍기 = 체력 50% 이하부터 쓰는 전방 부채꼴(더 큰 피해) → 탱커 외 인원은 정면 피하기',
            d: [BOSS(TA, { r: 16 }), CN(BXY, 0, 90, 52, 3, 'bad', 3), CN(BXY, 0, 100, 56, 4, 'bad', 4)],
            start: ENTRY,
            steps: [
              homeLine(TA),
              '[뼈대 꺾기] 예고 없는 근접 공격: 피해는 작으며 H1이 T1 체력을 관리합니다.',
              '[연속 타격] 전방 부채꼴: 큰 피해이므로 탱커 외 인원은 보스 정면을 피합니다.',
              '[팔꿈치 찍기] 체력 50% 이하부터: 연속 타격보다 피해가 큰 전방 부채꼴입니다. 정면에는 T1만 섭니다.'
            ],
            seq: [
              homeScene(TA),
              { s: '근접 공격', mk: ['T1'], mkc: RED },
              { s: '전방 부채꼴', cast: '연속 타격', by: TA, mk: [] },
              { s: '50% 이하 부채꼴', cast: '팔꿈치 찍기', by: TA }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['정면 = T1만', '팔꿈치 찍기 = 50% 이하'] },

          { h: '깊은 보이드의 노예 = 처치 불가 · 소방용수 = 원 4개 → 흩어져서 밖으로 · 암석의 질주 = 전원', cast: '소방용수',
            cap: '높은 단 위에 대상 지정이 불가능한 노예 등장(처치 불가) · 소방용수 = 전장 곳곳 원형 범위 4개 → 흩어진 상태에서 밖으로 · 암석의 질주 = 예고 없이 파티 전원 피해 → H1 회복',
            d: [BOSS(TA, { r: 16 }), B(SL, [48, -70], BC[SL], { r: 10, sq: 1 }),
              ...AQ.map(xy => ZC(xy, 16, 2, 'warn', 2)), ...AQ.map(xy => ZC(xy, 16, 3, 'bad', 3))],
            start: HOME,
            steps: [
              `[${SL}] 높은 단 위에 등장: 대상 지정이 불가능해 처치할 수 없으므로 아래 기술을 피하며 보스에 집중합니다.`,
              '[소방용수 전조] 전장 곳곳에 원형 범위 4개: 서로 흩어진 상태에서 장판 밖으로 피합니다.',
              '[소방용수] 원 터짐: 밖으로 나왔다면 맞지 않습니다.',
              '[암석의 질주] 예고 없이 파티 전원에게 피해: H1이 피해를 회복합니다.'
            ],
            seq: [
              { s: '노예 등장 · 흩어지기', mv: SPREAD },
              { s: '원 4개 · 밖으로', cast: '소방용수', by: SL, mv: AQOUT },
              { s: '원 터짐', mv: AQOUT },
              { s: '파티 전원', cast: '암석의 질주', by: SL, mk: RN, mkc: RED }
            ],
            seqMap: [1, 2, 3, 4],
            kp: ['노예 = 처치 불가 · 보스 집중', '소방용수 = 흩어져서 밖으로'] }
        ] },

      /* ---------------- 바트라알 ---------------- */
      { id: 'ddz3', name: '바트라알', color: '#6a3a5a',
        wake: '최종 보스. 황폐화는 대부분의 파티원이 한 번에 쓰러지니 반드시 피하고, 크리스탈이 보스와 연결되면 즉시 처치합니다.',
        cards: [
          { h: '기본 자리 · 잔혹한 운명 = 정면 한 명 · 잔혹한 도살자 · 잔혹한 빛무리 = 보스 주변 원', cast: '잔혹한 빛무리',
            cap: '잔혹한 운명 = 예고 없이 보스 정면 한 명에게 큰 피해 → 정면에는 T1만 · 잔혹한 도살자 = 무작위 한 명 예고 없는 원거리 공격(중간 피해) · 잔혹한 빛무리 = 보스 주변 원(7.4부터 시전 · 예고) → 떨어지기',
            d: [BOSS(BA), ZC(BXY, 30, 4, 'warn', 4), ZC(BXY, 30, 5, 'bad', 5)],
            start: ENTRY,
            steps: [
              `[${BA}] 기본 자리: 보스 정면에는 T1만 섭니다. D1은 옆, H1 · D2는 조금 떨어져서 공격합니다.`,
              '[잔혹한 운명] 예고 없이 보스 정면 한 명에게 큰 피해: H1이 T1 체력을 관리합니다.',
              '[잔혹한 도살자] 무작위 파티원(예: H1)에게 예고 없는 원거리 공격: 피해는 중간 정도이며 H1이 회복합니다.',
              '[잔혹한 빛무리 전조] 보스 주변 원형 범위: 예고를 보고 보스에게서 떨어집니다.',
              '[잔혹한 빛무리] 원 터짐: 떨어져 있으면 맞지 않습니다.'
            ],
            seq: [
              homeScene(BA),
              { s: '정면 한 명', mk: ['T1'], mkc: RED },
              { s: '원거리 공격', mk: ['H1'], mkc: RED },
              { s: '보스에게서 떨어지기', cast: '잔혹한 빛무리', by: BA, mk: [], mv: { T1: [0, -46], D1: [30, 16] } },
              { s: '원 터짐', mv: { T1: [0, -46], D1: [30, 16] } }
            ],
            seqMap: [1, 2, 3, 4, 5],
            kp: ['정면 = T1만', '빛무리 = 보스에게서 떨어지기'] },

          { h: '황폐화 = 조준 표식 → 긴 직선 · 대상자는 다른 사람 쪽을 향하지 않게', cast: '황폐화',
            cap: '보스가 한 명에게 조준 표식 → 몇 초마다 그 방향으로 긴 직선 범위(대부분의 파티원은 한 번에 쓰러짐) → 반드시 피하기 · 표식 대상자는 직선이 다른 파티원 쪽을 향하지 않게',
            d: [BOSS(BA), BD(BXY, reach(BXY, D2OUT, 110), 18, 2, 'warn', 2, { clip: 1 }), BD(BXY, reach(BXY, D2OUT, 110), 18, 3, 'bad', 3, { dl: 0.5, clip: 1 })],
            start: HOME,
            steps: [
              '[황폐화] 조준 표식(예: D2): 보스가 몇 초마다 그 방향으로 긴 직선 범위 공격을 합니다.',
              '[표식 대상자] 서는 자리: 직선이 다른 파티원 쪽을 향하지 않게 섭니다(예: D2는 파티에서 떨어진 동쪽으로).',
              '[황폐화] 긴 직선: 대부분의 파티원은 한 번에 쓰러지므로 반드시 피합니다.'
            ],
            seq: [
              { s: '조준 표식', cast: '황폐화', by: BA, mk: ['D2'], mkc: AIM },
              { s: '파티에서 떨어지기', mv: { D2: D2OUT }, mk: ['D2'], mkc: AIM },
              { s: '긴 직선', cast: '황폐화', by: BA, mk: [], mv: { D2: [58, 14] } }
            ],
            seqMap: [1, 2, 3],
            kp: ['황폐화 = 반드시 피하기', '대상자 = 파티 쪽으로 향하지 않게'] },

          { h: '크리스탈 연결 = 보스 무적 → 편속성 크리스탈 즉시 처치 (보스 체력 약 25%마다)', cast: '',
            cap: '보스와 크리스탈 사이에 보라색 빛줄기가 연결되면 보스가 무적 · 크리스탈은 정해진 순서로 보스 체력 약 25%마다 활성화 → 황폐화를 피하면서 최대한 빨리 처치',
            d: [BOSS(BA), B(CR, [-50, -44], BC[CR], { r: 9, sq: 1, gq: 3 })],
            start: { T1: HOME.T1, D1: HOME.D1, H1: HOME.H1, D2: [58, 14] },
            steps: [
              `[${CR}] 보스와 보라색 빛줄기로 연결: 보스가 무적이 됩니다. 크리스탈은 정해진 순서로 보스 체력 약 25%마다 활성화됩니다.`,
              `[${CR}] 즉시 처치: 황폐화를 피하면서 크리스탈을 최대한 빨리 처치합니다.`,
              '[크리스탈 처치] 크리스탈이 쓰러지면: 다시 보스를 공격합니다.'
            ],
            seq: [
              { s: '빛줄기 연결', beam: { from: CR, to: BA, c: VOID }, mk: [BA], mkc: VOID },
              { s: '크리스탈 처치', beam: { from: CR, to: BA, c: VOID }, mv: { D1: [-30, -30], D2: [-34, -54], H1: [-30, 10] }, tg: { T1: CR, D1: CR, D2: CR } },
              { s: '보스로', mk: [], mv: HOME, mvAfter: true, tg: { T1: BA, D1: BA, D2: BA } }
            ],
            seqMap: [1, 2, 3],
            fx: [['e', '무적', BA, '크리스탈과 빛줄기로 연결된 동안', '크리스탈 처치']],
            kp: ['빛줄기 = 보스 무적', '크리스탈 = 즉시 처치'] },

          { h: '지옥의 사자 = 체력 약 30% · 세 번째 크리스탈 파괴 뒤 → 주는 피해량 증가 · 황폐화 수시로', cast: '지옥의 사자',
            cap: '체력 약 30%이고 세 번째 크리스탈이 파괴된 뒤 사용 · 보스에게 영구 주는 피해량 증가 · 이후 황폐화를 수시로 → 계속 피하며 마무리',
            d: [BOSS(BA), BD(BXY, reach(BXY, H1OUT, 110), 18, 2, 'warn', 2, { clip: 1 }), BD(BXY, reach(BXY, H1OUT, 110), 18, 3, 'bad', 3, { dl: 0.5, clip: 1 })],
            start: HOME,
            steps: [
              '[지옥의 사자] 체력 약 30% · 세 번째 크리스탈 파괴 뒤: 보스에게 영구 주는 피해량 증가가 걸립니다.',
              '[황폐화] 수시로: 표식 대상자(예: H1)는 직선이 다른 파티원 쪽을 향하지 않게 서고, 모두 직선을 피합니다.',
              '[마무리] 황폐화를 계속 피하며: 보스를 공격해 마무리합니다.'
            ],
            seq: [
              { s: '주는 피해량 증가', cast: '지옥의 사자', by: BA, mk: [BA], mkc: RED },
              { s: '조준 표식', cast: '황폐화', by: BA, mk: ['H1'], mkc: AIM, mv: { H1: H1OUT } },
              { s: '긴 직선 · 마무리', mk: [], mv: { H1: [-56, 36] } }
            ],
            seqMap: [1, 2, 3],
            fx: [['e', '주는 피해량 증가', BA, '지옥의 사자 이후 영구', '—']],
            kp: ['30% 이후 = 황폐화 수시로', '계속 피하며 마무리'] }
        ] }
    ]),
    SRC: [
      ['공개 위키 · 던전 문서', 'https://ffxiv.consolegameswiki.com/wiki/Dzemael_Darkhold'],
      ['게임 데이터 · 영문 몹 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/BNpcName.csv'],
      ['게임 데이터 · 영문 기술 이름', 'https://raw.githubusercontent.com/xivapi/ffxiv-datamining/master/csv/en/Action.csv'],
      ['게임 데이터 · 한글 몹 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/BNpcName.csv'],
      ['게임 데이터 · 한글 기술 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Action.csv'],
      ['게임 데이터 · 한글 상태 이름', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/Status.csv'],
      ['게임 데이터 · 한글 지명', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/PlaceName.csv'],
      ['게임 데이터 · 한글 던전 정보', 'https://raw.githubusercontent.com/Ra-Workspace/ffxiv-datamining-ko/master/csv/ContentFinderCondition.csv']
    ],
    audit: '공개 위키의 던전 문서(7.4 기준)와 한섭 · 영문 게임 데이터(기술 · 몹 · 상태 이름)를 대조해 씀 · 편속성 크리스탈 이름은 바트라알의 7.4 기술 번호 묶음과 적 목록으로 확인 · 영상은 보지 않음 · 위치 데이터가 없어 방 모양 · 자리 · 보이드물질 · 소방용수 원 위치 · 크리스탈 · 노예 위치는 예시 · 확인 못 함: 크리스탈의 수와 활성화 위치 순서(위치 정보라 뺌) · 노예의 수'
  });
})();
