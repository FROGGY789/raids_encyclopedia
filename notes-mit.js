/* notes-mit.js — 카드별 버프·디버프 표시 + 페이즈별 외생기(파티 경감기) 타이밍
 *
 * window.JamMit
 *   fx(key)                 'phaseId:카드번호' 의 버프·디버프 목록
 *   fxHtml(key)             카드 안에 넣는 "걸리는 버프·디버프" 상자 HTML
 *   fxNames(key)            공략 문장에서 강조할 이름들
 *   phaseHtml(set, phId, jobs)  페이즈 머리에 넣는 외생기 타이밍 표 HTML (jobs: {T1:'WAR',...} 없으면 역할 기준)
 *   kitHtml(set, jobs)      그 공략 레벨에서 쓸 수 있는 / 못 쓰는 외생기 목록 HTML
 *
 * 스킬 이름·습득 레벨·재사용 시간은 한국 서버 게임 데이터(Action) 기준.
 * 시각은 보통 클리어 기준 어림값(체력으로 넘어가는 페이즈는 딜에 따라 당겨지거나 밀림).
 */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ================= 버프·디버프 =================
   * [종류, 이름, 누구에게, 효과, 할 일]
   * 종류: d = 나쁜 디버프 · b = 좋은 버프/우리 편 효과 · e = 적 강화 · m = 징표·표식(대상 지정) */
  const FX = {
    /* ---------- 절 알테마 ---------- */
    'garuda:0': [['m', '삭풍의 노래 징표', '힐러 1명', '징표 대상 방향으로 150° 부채꼴 피해', 'T2가 가루다와 힐러 사이에 서서 대신 맞음'], ['d', '기절', '반동 기류에 맞은 사람', '전방 부채꼴에 맞으면 기절', 'T1 말고는 정면에 서지 않기']],
    'garuda:1': [['d', '저기압', '가시깃털 돌개바람에 맞은 사람(T2)', '맞을 때마다 1스택 · 3스택이 되면 전멸급 피해', '2스택에서 멈추고 3번째 공격 전에 가시깃털 처치'], ['d', '수면', '부드러운 깃털 근처', '깃털을 오래 두면 잠듦', '부드러운 깃털은 광역으로 빨리 처치']],
    'garuda:2': [['b', '고기압 장판(초록 거품)', '장판 안에 들어간 사람', '들어가는 순간 저기압 스택이 전부 정화됨', '정해진 사람만 정해진 순서로 들어가기'], ['e', '가루다 스택', '가루다', '누가 정화할 때마다 가루다 1스택 · 4스택이면 각성', '정화 횟수를 세면서 진행'], ['d', '저기압', '바람의 칼날을 장판 밖에서 맞은 사람', '+1스택', 'T2·D1·D2만 1스택 남는 게 정상']],
    'garuda:3': [['d', '저기압', '바람의 칼날을 맞은 전원', '전원 +1스택(T2·D1·D2는 2스택)', 'D1 → 힐 → D2 순서로 장판에서 정화'], ['e', '가루다 스택', '가루다', '정화 2번 → 가루다 3스택', '4스택(각성)은 뇌우고기압 때']],
    'garuda:4': [['m', '삭풍의 노래 징표', '탱커가 아닌 2명', '각 자매 방향으로 부채꼴 피해', 'T1은 반시계, T2는 시계로 찾아서 자매 앞을 막기']],
    'garuda:5': [['m', '뇌우고기압 줄', '서쪽 = T2 · 동쪽 = D4', '줄이 터지면 대상 주변 광역 피해', '본대에서 멀리 떨어져서 받기'], ['e', '각성', '가루다', '4스택 → 각성 · 공격이 세짐', '생존기·파티 경감 준비']],
    'garuda:6': [['e', '각성', '가루다', '하강 기류가 쉐어 공격으로 바뀜', '쉐어 인원 미리 정하기'], ['b', '한계 돌파 빛 장판', '처치 자리', '밟은 사람에게 LB 게이지', '힐러가 밟기']],
    'ifrit:1': [['b', '보호막', '전원', '보호막이 폭렬 난사 피해를 다 막으면 넉백도 안 됨', '힐러가 지옥의 화염 뒤 바로 다시 씌우기'], ['b', '넉백 방지(견고한 마법·거리 유지)', '본인', '넉백만 막아 줌(피해는 그대로)', '보호막이 모자랄 때 대신']],
    'ifrit:2': [['m', '열풍', '무작위 힐러 1명', '대상 주변에 일정 간격으로 폭발', 'T1 반대편 외곽으로 혼자 빠지기'], ['d', '염옥의 사슬', '무작위 딜러 + 어그로 2순위', '두 사람을 잇는 사슬, 멀리 떨어질수록 아픔', '연결된 둘이 너무 벌어지지 않게'], ['e', '각성(파란 이프리트)', '이프리트', '말뚝 4개를 다 처리하면 파란 오라로 각성', '이후 돌진 뒤에 X자 잔불이 깔림']],
    'ifrit:3': [['m', '열풍', '힐러 2명(차례로)', '대상 주변에 반복 폭발', '첫 번째는 왼쪽 아래, 두 번째는 반대편'], ['m', '화염 작열(쉐어)', '딜러 1명', '대상 위치에 쉐어 피해', '열풍 힐러 둘을 뺀 6명이 모여 나눠 맞기']],
    'ifrit:4': [['e', '각성 잔불', '파란(진짜) 이프리트', '지나간 뒤 약 3초 후 X자 잔불(예고 없음)', '파란 이프리트 기준 90°·180° 위치에서 멈추기']],
    'ifrit:5': [['m', '화염 작열(쉐어)', '딜러 1명', '8명 쉐어', '전원 모여 맞기'], ['b', '한계 돌파 빛 장판', '처치 자리', 'LB 게이지', '캐스터가 타이탄 착지 뒤에 밟기']],
    'titan:0': [['b', '한계 돌파 빛 장판', '이프리트 처치 자리', 'LB 게이지', '대지 붕괴가 끝난 뒤 캐스터가 밟기']],
    'titan:1': [['m', '화강암 감옥 징표', '3명', '잠시 뒤 그 자리에 갇힘', '다음 카드의 우선순위대로 일렬로 서기']],
    'titan:2': [['d', '화강암 감옥', '징표 받은 3명', '갇혀서 못 움직임 · 갇힌 채 피해를 받음', '첫 산사태만 피하고, 두 번째는 맞아도 됨'], ['e', '각성 스택', '타이탄', '진흙 장판이 타이탄 발밑까지 이어지면 스택', '감옥 순서·위치를 지켜야 이어짐']],
    'titan:3': [['e', '각성', '타이탄', '산사태 2세트가 예고 없이 사이를 가름', '1세트가 지나간 자리로 들어가기'], ['d', '화강암 감옥', '무작위 힐러 1명', '갇힘', '산사태 전에 바로 부수기']],
    'titan:4': [['b', '한계 돌파 빛 장판', '처치 자리', 'LB 게이지', '근딜이 밟기']],
    'laha:0': [['d', '죽음의 선고(파멸)', '전원', 'HP 1 + 시간이 끝나면 사망', '힐러 LB3로 한 번에 해제'], ['m', '마도비트 자폭', '마도비트 6개', '12초 뒤 자폭', '캐스터 LB3로 처리, 남은 건 각자']],
    'ultima:0': [['m', '유도 레이저', '어그로 2순위', '강한 단일 공격', 'T1 1위 · T2 2위 유지']],
    'ultima:1': [['m', '흡착식 에테르 폭뢰', '현재 탱커', '터질 때 큰 피해', '탱커가 생존기로 받기'], ['m', '유도 레이저', '어그로 2순위', '강한 단일 공격', 'T1이 잠깐 교대해서 무적기']],
    'ultima:2': [['d', '저기압', 'D3(1스택 보유)', '쌓이면 위험', '뇌우고기압 줄을 D3가 받아 정화'], ['m', '뇌우고기압 줄', '첫 번째 D3 · 두 번째 열풍 힐러', '대상 주변 광역', '본대에서 떨어져 받기'], ['m', '열풍', '힐러 1명', '대상 주변 반복 폭발', '남쪽으로 빠지기'], ['m', '화염 작열(쉐어)', '1명', '쉐어 피해', '뭉쳐서 나눠 맞기']],
    'ultima:3': [['b', '보호막', '전원', '폭렬 난사 넉백을 보호막으로 막음', '폭렬 난사 전에 반드시'], ['m', '유도 레이저', '어그로 2순위', '강한 단일 공격', '한 번은 T1, 다음은 T2가 무적기']],
    'ultima:4': [['m', '용암 분출 대상', '산개한 사람 중 일부', '발밑 장판', '산개 자리를 지키며 확인'], ['m', '삭풍의 노래 징표', '2명', '자매 방향 부채꼴', '탱커 뒤로 숨기'], ['d', '화강암 감옥', '징표 대상', '갇힘', '빨리 부숴 주기'], ['m', '뇌우고기압 줄', 'T1(저기압 보유)', '대상 주변 광역', '본대와 떨어지기']],
    'ultima:5': [['b', '넉백 방지', '본인', '에테르 폭발 넉백은 넉백 방지로 막을 수 있음', '구슬 동선이 꼬이면 사용']],
    'ultima:6': [['m', '흡착식 에테르 폭뢰', '3명', '하나씩 터질 때마다 큰 피해', '1번째 T1+H2 · 2번째 D3+강한 보호막 · 3번째 T2+H2 경감']],

    /* ---------- 극 이프리트 ---------- */
    'ifex1:0': [['d', '열화상', '소각을 맞은 탱커', '맞을 때마다 최대 HP가 줄어드는 디버프가 쌓임', '3스택(공대에 따라 4)에서 T2가 도발로 교대 · 풀릴 때까지 쉬기']],
    'ifex1:1': [['b', '넉백 방지(견고한 마법·거리 유지)', '본인', '넉백만 막음(피해는 그대로)', '외곽 불벽 쪽으로 밀릴 것 같으면 사용']],
    'ifex1:2': [['m', '뜨거운 바람', '힐러 1명', '대상 위치에 여러 번 폭발 + 넉백', '3시·9시 외곽으로 혼자 빠지기'], ['m', '용암 분출 3연속', '딜러 3명(차례로)', '팡·팡·팡 차례로 발밑 원형 장판', '딜러 4명이 이프리트 뒤에 모여 있다가 장판마다 덩어리째 한 걸음씩'], ['m', '용암 분출 단발', 'T2', '발밑 원형 장판 1번', '오른쪽 다리에서 바깥으로 한 걸음 빠졌다가 복귀']],
    'ifex1:3': [['d', '받는 피해 증가', '전원', '말뚝이 부서질 때마다 전체 피해(인퍼널 서지) + 쌓임', '한 개씩 부수고 힐 확인 후 다음'], ['m', '용암 분출 단발', 'T2', '말뚝 치는 동안 T2 발밑 1번', '한 걸음 빠졌다가 복귀']],
    'ifex1:4': [['b', '보호막', '전원', '지옥의 화염 피해를 줄임', '말뚝 마지막 하나 전에 미리']],
    'ifex2:0': [['d', '받는 피해 증가', '전원', '말뚝 7개라 더 많이 쌓임', '한 개씩, 힐 확인 후 다음'], ['m', '뜨거운 바람', '힐러 1명', '반복 폭발 + 넉백', '북쪽으로 빠져 있다가 끝나면 합류'], ['m', '용암 분출 단발', 'T2', '발밑 장판 1번', '한 걸음 빠졌다가 복귀']],
    'ifex2:1': [['d', '염옥의 사슬', 'T2 + 딜러 1명', '받는 피해 증가 + 지속 피해 + 주는 피해 감소 · 둘이 멀수록 셈', 'T2가 딜러 쪽으로 와서 붙어 같이 이동']],
    'ifex2:2': [['b', '보호막', '전원', '지옥의 화염 피해를 줄임', '말뚝이 거의 다 부서질 때 미리']],
    'ifex3:0': [['d', '받는 피해 증가', '전원', '13개라 크게 쌓임', '힐러는 부서질 때마다 피 채우기'], ['e', '지옥의 화염 앞당김', '이프리트', '이프리트 HP가 많이 떨어지면 화염이 빨라짐', '말뚝 페이즈에는 이프리트 딜 금지']],
    'ifex3:1': [['b', '보호막', '전원', '지옥의 화염 피해를 줄임', '13개 다 부수기 직전에']],

    /* ---------- 극 타이탄 ---------- */
    'tiex1:0': [['b', '넉백 방지', '탱커', '산사태 넉백을 막음', '정면에서 받을 때 사용(낙사 방지)']],
    'tiex1:1': [['m', '대지의 무게', '무작위 대상들', '서 있던 자리에 원형 장판', '6시에 모였다가 다 같이 한 방향으로']],
    'tiex2:0': [['d', '화강암 감옥', '딜러 1명 + 힐러 1명', '갇혀서 못 움직임 · 계속 피해 · 둘 사이 노란 선 = 너무 가까움', '딜러는 타이탄 밑, 힐러는 남쪽 외곽 → 딜러 먼저 구출']],
    'tiex2:2': [['b', '넉백 방지', '탱커', '대격진 넉백을 막음', '외곽을 등지고 있을 때 사용']],
    'tiex3:0': [['e', '무적', '타이탄', '심장이 있는 동안 타이탄은 무적', '시너지·LB를 심장에'], ['d', '격진', '전원', '여러 번 이어지는 전체 피해', '힐러는 지속 회복 · 파티 경감']],
    'tiex4:0': [['e', '소프트 전멸', '타이탄', '전투 10분이 지나면 대격진(넉백)을 계속 씀', '넉백 방지로 잠깐 버틸 뿐 → 그 전에 처치']],

    /* ---------- 극 가루다 ---------- */
    'gaex1:0': [['d', '기절', '반동 기류에 맞은 사람', '정면 부채꼴 + 기절', '정면은 T1만']],
    'gaex1:1': [['m', '바람의 칼날', '무작위 대상', '대상 주변 피해', '원딜·힐러는 살짝 퍼지기']],
    'gaex1:2': [['d', '태풍의 눈(보라 영역)', '외곽에 서 있는 사람', '외곽 보라 영역에서 지속 피해', '기둥 안쪽으로'], ['b', '돌기둥 엄폐', '기둥 뒤에 숨은 사람', '삭풍의 노래를 막아 줌', '가루다와 나 사이에 기둥']],
    'gaex1:3': [['d', '수면', '전원', '부드러운 깃털(Satin Plume)을 남겨 두면 전원 잠듦', '부드러운 깃털(수면) 먼저 → 나머지']],
    'gaex2:0': [['e', '피해 감소(최대 8중첩)', '치라다·수파르나', '서로 가까우면 쌓임', '남북으로 멀리 떼기']],
    'gaex2:2': [['b', '돌기둥', '전원', '남은 기둥이 많을수록 전체 공격이 약해짐', '그 전까지 기둥 보존']],
    'gaex3:0': [['d', '저기압', '초록 깃털이 공격한 사람(탱커)', '쌓임 · 3스택이면 전멸', '2스택에서 도발로 교대']],
    'gaex3:1': [['b', '고기압 영역', '안에 들어간 사람', '삭풍의 비명 피해를 막아 줌', '폭발이 끝난 뒤 전원 안으로']],
    'gaex4:0': [['d', '저기압', '탱커', '쌓임', 'P3처럼 2스택 교대']],
    'gaex4:1': [['b', '고기압 영역', '안에 들어간 사람', '삭풍의 비명 피해를 막아 줌', '초록 깃털 → 폭발 피하고 → 안으로']],

    /* ---------- 극 모그루 모그 ---------- */
    'mgex1:1': [['e', '투혼', '왕 주변 모그리', '왕 근처 모그리에게 강화가 쌓임', '3중첩이면 반대 탱커가 왕만 도발해서 떼어 놓기']],
    'mgex3:1': [['e', '폼폼 플레어·폼폼 홀리 시전', '흑마(4)·백마(3)', '흑마 폼폼 플레어는 끝까지 시전되면 전멸', '5번 때려서 끊기(횟수 기준 · 죽이지는 않기)']],
    'mgex3:2': [['d', '빨간 디버프(회전모그마)', '무작위 2명', '약 4초 안에 안 풀면 사망', '대상은 중앙으로 · H1은 파티 목록 위에서, H2는 아래에서 에스나'], ['e', '폼폼 홀리 시전', '백마(3)', '바닥이 보라빛으로 바뀌며 동시에 시전', '5번 때려서 끊기']],
    'mgex3:3': [['m', '흑마 메테오 2연속', '무작위 위치', '작은 원 1세트 → 약 2초 뒤 2세트', '두 번 다 확인하고 빠지기 · 두 번 맞으면 위험']],
    'mgex3:4': [['d', '일대일 결투 사슬', '나이트에 가장 가까운 3명', '묶여서 못 움직임', '에스나: 힐러 → 딜러 → 탱커 순'], ['m', '죽음의 화살비(노란 표식)', '나이트에서 가장 먼 3명', '궁수에게 멀수록 피해가 큼', '궁수 쪽으로 가까이, 서로 겹치지 않기']],
    'mgex3:5': [['e', '어그로 초기화', '전 탱커', '바닥에서 별이 터지면 어그로가 리셋', '탱커가 즉시 담당을 다시 도발'], ['m', '죽음의 화살비', '3명', '궁수에게 멀수록 아픔', '궁수 쪽으로 빨리 달리기'], ['m', '압도', '나이트·전사 앞', '바닥에 주황색 가는 부채꼴', '안에 있으면 빠지기']],
    'mgex4:0': [['e', '전체 메테오', '전원', '소형이 죽을 때마다 왕이 쓰는 피할 수 없는 전체 공격', '중앙에 모여 광역 회복·보호막 · 피 꽉 채우기'], ['d', '쇠약', '부활한 사람', '이 상태로 메테오를 맞으면 거의 사망', '부활 직후엔 우선 힐']],

    /* ---------- 극 리바이어선 ---------- */
    'lvex1:0': [['e', '물리 반사', '머리', '물리 원거리 공격을 반사', '물리 원딜은 꼬리 (근딜은 붙어서 치면 반사 안 됨)'], ['e', '마법 반사', '꼬리', '마법 공격을 반사', '마법 딜러는 머리']],
    'lvex2:0': [['d', '히스테리(공포)', '전원(공포의 물줄기 3초) · 장판 밟은 사람(10초)', '마음대로 도망침(낙사 위험)', '파도이빨 사하긴부터 처치 · 장판 밟지 않기'], ['d', '수종·마비', '파도등뼈 장판 / 어그로 1위', '장판 밟으면 수종, 스턴 샷에 마비', '파도등뼈도 바로 처치']],
    'lvex2:1': [['d', '수경(힐 사거리 감소)', 'T2를 힐한 힐러', '힐할 때마다 쌓임 · 최대 16중첩이면 사실상 힐 불가 · 45초 지속', 'H1·H2가 번갈아 T2 힐 · 보통 8중첩쯤에서 교대']],
    'lvex3:2': [['b', '방어막', '갑판 전체', '장치를 켜면 해일 피해를 막음', '돌진을 피한 직후 켜기']],

    /* ---------- 극 시바 ---------- */
    'shex1:0': [['d', '지팡이 내성 감소', '검을 든 시바의 탱커', '다음 지팡이 공격에 약해짐', '다음 무기가 지팡이면 교대'], ['d', '검 내성 감소', '지팡이를 든 시바의 탱커', '다음 검 공격에 약해짐', '다음 무기가 검이면 교대']],
    'shex1:1': [['m', '얼음검(쉐어)', 'T1 방향 부채꼴', '맞은 사람 수로 나뉨', '7명이 T1 근처로'], ['d', '기절(빙하 강타)', '시바 앞 부채꼴', '큰 피해 + 기절', 'T1은 시바를 통과해 뒤로'], ['m', '폭설', '시바 주변 도넛', '예고 없음', '시바 발밑에 붙기']],
    'shex1:2': [['b', '넉백 방지(거리 유지·견고한 마법)', '본인', '천상의 일격 넉백을 막음', '중심에서 먼 자리라면 사용'], ['d', '얼어붙음', 'HP 70% 이후 벽에 닿은 사람', '움직일 수 없음', '파티가 얼음을 때려 구출']],
    'shex1:3': [['m', '우박 폭풍 마커', '무작위', '발밑 범위', '8방향 산개']],
    'shex1:4': [['e', '피해 증가(꿈의 얼음)', '시바', '맨손 공격 때마다 영구히 쌓임', '11중첩이면 다이아몬드 더스트로 전멸 · 그 전에 처치']],
    'shex2:1': [['m', '하늘색 마커', '4명', '대상 원형 피해', '대상끼리 떨어지기']],
    'shex3:2': [['d', '미끄러짐(얼음 바닥)', '전원', '움직이면 한 방향으로 쭉 미끄러짐', '딜 자리에서 멈춰 있기']],
    'shex3:1': [['d', '얼어붙음', '전원', '다이아몬드 더스트 동안 얼어붙음', '얼음 병사를 다 잡아야 큰 광역으로 끝남']],
    'shex4:1': [['m', '눈사태 마커', '1명', '마커 방향 직선 + 넉백', '6시 방향 선에서 받기'], ['d', '얼음 감옥', '외곽 밖으로 밀린 사람', '얼어붙음', '파티가 때려서 구출']],

    /* ---------- 극 라무 ---------- */
    'rmex1:1': [['m', '번개 폭풍', '무작위', '따라오는 원 + 고정 원', '서로 떨어지기, 물에 들어가지 않기']],
    'rmex1:2': [['b', '도전', '구슬 1~2개', '10초 지속', '딜러가 남은 구슬 치울 때'], ['b', '피뢰', '구슬 3개', '60초 지속 · 이게 없으면 번개 충격에 즉사', 'T2가 먹고 도발'], ['d', '축전', '구슬 4~6개', '받는 회복량 감소', '4개 이상 먹지 않기']],
    'rmex1:3': [['d', '혼돈(공포)', '탱커 아닌 무작위 2명(주황 조준 표식)', '번개 불꽃 때 중앙으로 끌려감', 'A로 모여 번개 폭풍을 맞아 해제']],
    'rmex1:4': [['d', '유혹', '공포를 못 푼 사람', '중앙으로 끌려가 번개 불꽃를 맞음', '혼돈의 일격를 꼭 풀기'], ['b', '피뢰', '탱커', '없으면 번개 충격(예고 없는 범위 탱버)에 즉사', '피뢰 상태로 받기 · 주변에 서지 않기']],
    'rmex2:0': [['e', '전멸 조건', '회색 심판자 6마리', '하나라도 남으면 심판의 벼락에 전멸', '6시부터 시계 방향으로 다 같이']],
    'rmex2:1': [['e', '전멸 조건', '라무', '심판자가 하나라도 남아 있으면 전멸', '전부 처치 후 언덕 위에 모이기']],
    'rmex3:0': [['d', '뇌신의 북소리(인과 + 천둥)', '무작위 2명', '행동할 때마다 피해 + 쌓이는 지속 피해 · 거리로는 안 풀림', '둘 중 한 명이 구슬 3개(피뢰)']],
    'rmex3:1': [['b', '피뢰', '탱커·뇌신의 북소리 대상', '구슬 3개씩', '교대용 3개와 뇌신의 북소리용 3개를 미리 나누기']]
  };

  /* ================= 외생기(파티 경감) 데이터 =================
   * 스킬: [이름, 습득 레벨, 재사용(초), 지속(초), 누가, 종류]  종류: party = 파티 전체 · self = 본인(탱커) */
  const SK = {
    reprisal: ['앙갚음', 22, 60, 15, 'T', 'party'], rampart: ['철벽 방어', 8, 90, 20, 'T', 'self'],
    addle: ['정신 교란', 8, 90, 15, 'caster', 'party'], feint: ['견제', 22, 90, 15, 'melee', 'party'],
    // 탱커 직업 파티 경감
    PLD_p: ['신성한 보호막', 56, 90, 30, 'PLD', 'party'], PLD_p2: ['결연한 수호자', 70, 120, 18, 'PLD', 'party'],
    WAR_p: ['뿌리치기', 68, 90, 30, 'WAR', 'party'], DRK_p: ['어둠의 포교자', 66, 90, 15, 'DRK', 'party'], GNB_p: ['빛의 심장', 64, 90, 15, 'GNB', 'party'],
    // 탱커 직업 개인 생존기
    PLD_s: ['경계', 38, 120, 15, 'PLD', 'self'], WAR_s: ['보복', 38, 120, 15, 'WAR', 'self'], DRK_s: ['그림자 장벽', 38, 120, 15, 'DRK', 'self'], GNB_s: ['성운', 38, 120, 15, 'GNB', 'self'],
    WAR_s2: ['전투의 짜릿함', 30, 90, 10, 'WAR', 'self'], DRK_s2: ['어두운 감정', 45, 60, 10, 'DRK', 'self'], GNB_s2: ['위장술', 6, 90, 20, 'GNB', 'self'],
    // 힐러 직업 파티 경감
    SCH_soil: ['야전치유진', 50, 30, 15, 'SCH', 'party'], SCH_fey: ['요정의 광휘', 40, 120, 20, 'SCH', 'party'], SCH_dep: ['전개전술', 56, 120, 0, 'SCH', 'party'],
    AST_cu: ['운명의 수레바퀴', 58, 60, 15, 'AST', 'party'], WHM_tp: ['절제', 80, 120, 20, 'WHM', 'party'], SGE_k: ['케이라콜레', 50, 30, 15, 'SGE', 'party'], SGE_h: ['전체론', 76, 120, 20, 'SGE', 'party'],
    // 원거리 물리 파티 경감
    BRD_p: ['방랑하는 음악가', 62, 120, 15, 'BRD', 'party'], MCH_p: ['책략가', 56, 120, 15, 'MCH', 'party'], DNC_p: ['수세의 삼바', 56, 120, 15, 'DNC', 'party'],
    // 유격 직업을 모를 때: 음유·기공·무도 공통 파티 경감(가장 낮은 습득 레벨 56 기준, 아이콘은 책략가)
    RNG_p: ['유격 파티 경감', 56, 120, 15, 'ranged', 'party', 'MCH_p'],
    // 힐러 힐업·생존기 (heal1 = 한 명(탱커)용 · healA = 파티 전체용)
    // 백마 Lv50: 거룩한 축복(위급할 때만 · 다른 게 없을 때 배정) · 메디카라(광역 지속 회복 GCD, 미리 깔기)
    WHM_bene: ['거룩한 축복', 50, 180, 0, 'WHM', 'heal1', null, 'last'], WHM_med2: ['메디카라', 50, 3, 15, 'WHM', 'healA', null, 'gcd'],
    WHM_tet: ['신의 이름', 60, 60, 0, 'WHM', 'heal1'], WHM_ben: ['신성한 축복', 66, 30, 15, 'WHM', 'heal1'], WHM_aqu: ['물의 장막', 86, 60, 8, 'WHM', 'heal1'],
    WHM_asy: ['성소', 52, 90, 24, 'WHM', 'healA'], WHM_ple: ['대사면', 70, 60, 0, 'WHM', 'healA'],
    SGE_dru: ['드루오콜레', 45, 1, 0, 'SGE', 'heal1'], SGE_tau: ['타우로콜레', 62, 45, 15, 'SGE', 'heal1'], SGE_hai: ['혈액', 70, 120, 15, 'SGE', 'heal1'],
    SGE_ixo: ['익소콜레', 52, 30, 0, 'SGE', 'healA'], SGE_phy: ['퓌시스 2', 60, 60, 15, 'SGE', 'healA'], SGE_pan: ['온혈액', 80, 120, 15, 'SGE', 'healA'], SGE_zoe: ['생명력', 56, 120, 30, 'SGE', 'healA']
  };
  const MELEE = ['MNK', 'DRG', 'NIN', 'SAM', 'RPR', 'VPR'], CASTER = ['BLM', 'SMN', 'RDM', 'PCT'], TANK = ['PLD', 'WAR', 'DRK', 'GNB'];
  const ROLES = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
  // 직업 정보가 없을 때 기본 구성: H1 백마 · H2 현자 · D1·D2 근딜 · D3 유격 · D4 마딜 (탱커는 직업 모름)
  const JOB_MIN = { SGE: 70, RPR: 70, VPR: 80, PCT: 80, GNB: 60, DNC: 60, SAM: 50, RDM: 50, DRK: 30, AST: 30, MCH: 30 };
  const GENERIC = { T1: 'T', T2: 'T', H1: 'WHM', H2: 'SGE', D1: 'melee', D2: 'melee', D3: 'ranged', D4: 'caster' };

  /* 시각(초, 풀 기준 어림) · 공격 이름 · 종류 · 탱커(탱버일 때)
   * 종류: big = 아주 센 전체 공격 · aoe = 전체 공격 · kb = 넉백 + 피해(보호막) · stack = 쉐어 · tb = 탱커 강공격 */
  const EV = {
    uwu: { lv: 70, ev: [
      ['garuda', 25, '삭풍의 노래', 'tb', 'T2', 0], ['garuda', 60, '대형 돌개바람(정화)', 'aoe', null, 2], ['garuda', 95, '바람의 칼날 ×2', 'aoe', null, 3], ['garuda', 150, '삭풍의 노래 ×2(자매)', 'tb', 'T1·T2', 4], ['garuda', 185, '뇌우고기압 · 각성', 'big', null, 5], ['garuda', 215, '각성 하강 기류(쉐어)', 'stack', null, 6],
      ['ifrit', 255, '지옥의 화염', 'big', null, 1], ['ifrit', 265, '폭렬 난사', 'kb', null, 1], ['ifrit', 285, '소각 ×3', 'tb', 'T2', 1], ['ifrit', 350, '말뚝 처리(파괴 피해)', 'aoe', null, 2], ['ifrit', 395, '화염 작열(6인 쉐어)', 'stack', null, 3], ['ifrit', 440, '소각 ×3', 'tb', 'T1', 5], ['ifrit', 455, '화염 작열(8인 쉐어)', 'stack', null, 5],
      ['titan', 480, '대지 붕괴(착지)', 'aoe', null, 0], ['titan', 495, '대지의 분노', 'big', null, 0], ['titan', 510, '바위 쪼개기 → 산 쪼개기', 'tb', 'T1', 0], ['titan', 560, '대격진', 'aoe', null, 1], ['titan', 610, '감옥·산사태', 'aoe', null, 2], ['titan', 650, '격진 8회', 'big', null, 4],
      ['laha', 700, '유폭', 'aoe', null, 0], ['laha', 735, '알테마', 'big', null, 0],
      ['ultima', 760, '마도 플레어', 'aoe', null, 0], ['ultima', 790, '유도 레이저', 'tb', 'T2', 1], ['ultima', 860, '유도 레이저', 'tb', 'T1', 1], ['ultima', 900, '화염 작열(쉐어)', 'stack', null, 2], ['ultima', 935, '마도 플레어', 'aoe', null, 2],
      ['ultima', 990, '폭렬 난사 + 폭풍의 눈', 'kb', null, 3], ['ultima', 1010, '유도 레이저', 'tb', 'T2', 3], ['ultima', 1030, '폭렬 난사 + 폭풍의 눈', 'kb', null, 3],
      ['ultima', 1085, '화염 작열(쉐어)', 'stack', null, 4], ['ultima', 1100, '마도 플레어', 'aoe', null, 4], ['ultima', 1130, '알테마', 'big', null, 5], ['ultima', 1140, '에테르 폭발', 'kb', null, 5],
      ['ultima', 1185, '에테르 폭뢰 1번째', 'big', null, 6], ['ultima', 1195, '에테르 폭뢰 2번째', 'big', null, 6], ['ultima', 1205, '에테르 폭뢰 3번째', 'big', null, 6], ['ultima', 1240, '지옥의 화염·대지의 분노', 'big', null, 6]
    ] },
    ifex: { lv: 50, ev: [
      ['ifex1', 15, '소각 ×3', 'tb', 'T1', 0], ['ifex1', 35, '폭렬 난사', 'kb', null, 1], ['ifex1', 55, '뜨거운 바람 + 용암 분출(힐러 1명 이탈)', 'aoe', null, 2], ['ifex1', 70, '소각(교대 후)', 'tb', 'T2', 0], ['ifex1', 110, '말뚝 4개 파괴(파괴마다 전체 피해)', 'aoe', null, 3, 3], ['ifex1', 135, '지옥의 화염(HP 50%)', 'big', null, 4],
      ['ifex2', 200, '폭렬 난사', 'kb', null, 1], ['ifex2', 235, '소각 + 염옥의 사슬', 'tb', 'T2', 1], ['ifex2', 270, '말뚝 7개 파괴', 'aoe', null, 0, 3], ['ifex2', 300, '지옥의 화염(HP 30%)', 'big', null, 2],
      ['ifex3', 365, '폭렬 난사', 'kb', null, 0], ['ifex3', 400, '소각', 'tb', 'T2', 0], ['ifex3', 440, '말뚝 13개 파괴', 'aoe', null, 0, 3], ['ifex3', 470, '지옥의 화염(HP 10%)', 'big', null, 1], ['ifex3', 540, '폭렬 난사', 'kb', null, 2], ['ifex3', 570, '소각', 'tb', 'T1', 2]
    ] },
    tiex: { lv: 50, ev: [
      ['tiex1', 15, '산 쪼개기(스택)', 'tb', 'T1', 0], ['tiex1', 40, '격진 4회', 'aoe', null, 0], ['tiex1', 60, '산 쪼개기(교대 후)', 'tb', 'T2', 0], ['tiex1', 80, '대지 붕괴(점프)', 'aoe', null, 2],
      ['tiex2', 115, '화강암 감옥(2명 갇힘 피해)', 'aoe', null, 0], ['tiex2', 130, '대격진', 'kb', null, 2], ['tiex2', 150, '격진 4회', 'aoe', null, 3], ['tiex2', 175, '산 쪼개기', 'tb', 'T1', 3], ['tiex2', 210, '바위폭탄', 'aoe', null, 1],
      ['tiex3', 250, '대지 붕괴 → 심장', 'aoe', null, 0], ['tiex3', 275, '대격진', 'kb', null, 0], ['tiex3', 295, '격진 4회', 'big', null, 1], ['tiex3', 330, '격진 4회', 'big', null, 1],
      ['tiex4', 365, '점프 → 큰 전체 공격', 'big', null, 0], ['tiex4', 395, '산 쪼개기', 'tb', 'T1', 0], ['tiex4', 440, '대격진', 'kb', null, 2], ['tiex4', 470, '격진 4회', 'aoe', null, 2], ['tiex4', 500, '산 쪼개기', 'tb', 'T2', 3], ['tiex4', 530, '전장 폭탄 + 격진 4회', 'big', null, 4]
    ] },
    gaex: { lv: 50, ev: [
      ['gaex1', 15, '하강 기류', 'tb', 'T1', 0], ['gaex1', 40, '바람의 칼날 · 마녀의 수레바퀴', 'aoe', null, 1], ['gaex1', 85, '삭풍의 노래(기둥 뒤) + 깃털비', 'aoe', null, 2],
      ['gaex2', 150, '자매 원형 장판', 'aoe', null, 1], ['gaex2', 215, '50% 중앙 전체 공격(기둥 수만큼)', 'big', null, 2],
      ['gaex3', 260, '저기압 쌓이는 탱커(지속 피해)', 'tb', 'T1', 0], ['gaex3', 300, '가루다 귀환 공격(고기압 안)', 'big', null, 1],
      ['gaex4', 360, '저기압 교대 탱커', 'tb', 'T2', 0], ['gaex4', 420, '가루다 귀환 공격(고기압 안)', 'big', null, 1], ['gaex4', 480, '저기압 교대 탱커', 'tb', 'T1', 0], ['gaex4', 540, '가루다 귀환 공격(고기압 안)', 'big', null, 1]
    ] },
    mgex: { lv: 50, ev: [
      ['mgex1', 40, '왕 교대(투혼 3중첩)', 'tb', 'T2', 1],
      ['mgex3', 110, '델타(중앙 삼각형)', 'aoe', null, 0], ['mgex3', 150, '폼폼 홀리 + 회전모그마', 'aoe', null, 2], ['mgex3', 185, '궁수 콤보(사슬·죽음의 화살비)', 'aoe', null, 4], ['mgex3', 210, '어그로 초기화 + 죽음의 화살비', 'aoe', null, 5],
      ['mgex2', 240, '공유 1회 직후', 'aoe', null, 1], ['mgex4', 245, '전체 메테오(소형 처치)', 'big', null, 0], ['mgex2', 330, '공유 2회 직후', 'aoe', null, 1], ['mgex4', 335, '전체 메테오(소형 처치)', 'big', null, 0],
      ['mgex4', 380, '마무리 중 소형 처치 메테오', 'big', null, 1]
    ] },
    lvex: { lv: 50, ev: [
      ['lvex1', 30, '공포의 물결', 'tb', 'T1', 1], ['lvex1', 40, '꼬리치기(나눠 맞기)', 'tb', 'T2', 1], ['lvex1', 55, '몸통 박기', 'kb', null, 2], ['lvex1', 95, '바다의 포효', 'aoe', null, 1],
      ['lvex2', 140, '공포의 물줄기(전원 히스테리)', 'aoe', null, 0], ['lvex2', 175, '꼬리 탱커(소금물 거울)', 'tb', 'T2', 1],
      ['lvex3', 215, '노란 거품 폭발(하나씩)', 'aoe', null, 0], ['lvex3', 240, '고속 돌진', 'kb', null, 1], ['lvex3', 275, '해일(방어막)', 'big', null, 2],
      ['lvex4', 330, '바다의 포효', 'aoe', null, 0], ['lvex4', 380, '파란 거품 폭발', 'tb', 'T2', 1], ['lvex4', 400, '해일', 'big', null, 1], ['lvex4', 450, '바다의 포효', 'aoe', null, 2]
    ] },
    shex: { lv: 50, ev: [
      ['shex1', 20, '얼음검(쉐어)', 'stack', null, 1], ['shex1', 35, '빙하 강타', 'tb', 'T1', 1], ['shex1', 50, '천상의 일격', 'kb', null, 2], ['shex1', 75, '우박 폭풍', 'aoe', null, 3], ['shex1', 95, '절대영도', 'big', null, 4],
      ['shex2', 140, '고드름 낙하', 'aoe', null, 1],
      ['shex3', 190, '얼음 병사 탱킹(4마리)', 'tb', 'T2', 0], ['shex3', 240, '다이아몬드 더스트', 'big', null, 1], ['shex3', 265, '영구동토(지속 피해)', 'aoe', null, 2],
      ['shex4', 290, '빙설난무(뒤로)', 'aoe', null, 0], ['shex4', 315, '눈사태', 'kb', null, 1], ['shex4', 360, '절대영도', 'big', null, 0], ['shex4', 400, '천상의 일격', 'kb', null, 1], ['shex4', 450, '절대영도', 'big', null, 0]
    ] },
    rmex: { lv: 50, ev: [
      ['rmex1', 20, '번개 충격(피뢰 필수)', 'tb', 'T1', 4], ['rmex1', 45, '번개 폭풍', 'aoe', null, 1], ['rmex1', 80, '번개 충격(교대 후)', 'tb', 'T2', 2], ['rmex1', 110, '번개 불꽃', 'aoe', null, 4],
      ['rmex2', 160, '심판자 처리 중 번개 폭풍', 'aoe', null, 0], ['rmex2', 200, '심판의 벼락', 'big', null, 1],
      ['rmex3', 240, '뇌신의 북소리 · 번개 폭풍', 'aoe', null, 0], ['rmex3', 275, '번개 충격', 'tb', 'T1', 1], ['rmex3', 320, '번개 폭풍(잦아짐)', 'aoe', null, 1], ['rmex3', 360, '번개 충격', 'tb', 'T2', 1]
    ] }
  };
  // 창천 극(notes-hw.js 로 등록된 공략)의 버프·디버프와 외생기 타이밍 합치기
  { const H = window.JAM_HW_MIT; if (H) { Object.assign(FX, H.FX || {}); Object.assign(EV, H.EV || {}); } }
  const setOfPhase = ph => { for (const k in EV) if (EV[k].ev.some(e => e[0] === ph)) return k; return null; };

  // 역할 칸(T1..D4)마다 들고 있는 외생기 → [{k, who}]
  function toolsOf(jobs, lv) {
    const out = [], bad = [];
    const push = (k, who) => { const s = SK[k]; if (!s) return; (s[1] <= lv ? out : bad).push({ k, who, s }); };
    ROLES.forEach(r => {
      const j = jobs && jobs[r];
      let g = j || GENERIC[r];
      // 직업 자체가 그 레벨에 없으면(현자 70 · 리퍼 70 · 건브레이커 60 · 무도가 60 …) 그 레벨에 있는 같은 역할로 바꿈
      if ((JOB_MIN[g] || 1) > lv) g = r[0] === 'T' ? 'T' : r[0] === 'H' ? (g === 'SGE' ? 'SCH' : 'WHM') : MELEE.includes(g) ? 'melee' : CASTER.includes(g) ? 'caster' : 'ranged';
      if (r[0] === 'T') { push('reprisal', r); push('rampart', r); if (TANK.includes(g)) { push(g + '_p', r); push(g + '_p2', r); push(g + '_s', r); push(g + '_s2', r); } }
      else if (r[0] === 'H') {
        if (g === 'SCH') { push('SCH_soil', r); push('SCH_fey', r); push('SCH_dep', r); } else if (g === 'AST') push('AST_cu', r);
        else if (g === 'WHM') ['WHM_tp', 'WHM_tet', 'WHM_ben', 'WHM_aqu', 'WHM_asy', 'WHM_ple', 'WHM_bene', 'WHM_med2'].forEach(k => push(k, r));
        else if (g === 'SGE') ['SGE_k', 'SGE_h', 'SGE_dru', 'SGE_tau', 'SGE_hai', 'SGE_ixo', 'SGE_phy', 'SGE_pan', 'SGE_zoe'].forEach(k => push(k, r));
      }
      else {
        if (MELEE.includes(g) || g === 'melee') push('feint', r);
        else if (CASTER.includes(g) || g === 'caster') push('addle', r);
        else if (['BRD', 'MCH', 'DNC'].includes(g)) push(g + '_p', r);
        else if (g === 'ranged') push('RNG_p', r);
      }
    });
    return { ok: out, bad };
  }

  const mmss = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
  // 전반·후반이 따로인 층: 후반은 1000초부터 적혀 있음(재사용 계산이 섞이지 않게) → 보여 줄 때는 후반 시작 = 0:00
  const half2 = (ph, t) => t >= 1000 && /^(e12s1|pd4s|pd8s|pd12s)/.test(ph), tAt = (ph, t) => mmss(half2(ph, t) ? t - 1000 : t);
  // 시간 순서대로 쿨이 돌아온 경감기를 배정. 센 공격엔 긴 쿨 기술, 약한 공격엔 짧은 쿨 기술을 먼저.
  // 약한 공격에 긴 쿨 기술을 쓰면 다음 센 공격 때 쿨이 안 돌아오는 경우는 건너뜀.
  function plan(set, jobs) {
    const D = EV[set]; if (!D) return null;
    const lv = D.lv, T = toolsOf(jobs, lv), party = T.ok.filter(x => x.s[5] === 'party'), self = T.ok.filter(x => x.s[5] === 'self'),
      heal1 = T.ok.filter(x => x.s[5] === 'heal1'), healA = T.ok.filter(x => x.s[5] === 'healA');
    // 페이즈(보스)마다 시각을 0:00부터 다시 적은 공략: 이어 붙인 시각 G 로 재사용을 계산 (연합 레이드는 보스 사이에 전부 돌아옴)
    const ally = /^(ct|mh|sbiv|shbnr|ewmy)\d$/.test(set), G = []; let base = 0;
    D.ev.forEach((e, i) => { const q = D.ev[i - 1]; if (q && q[0] !== e[0] && e[1] < q[1]) base += q[1] + (ally ? 1000 : 0); G.push(base + e[1]); });
    const last = new Map(), id = x => x.k + '@' + x.who;
    const ready = (x, t) => !last.has(id(x)) || last.get(id(x)) + x.s[2] <= t;
    const nextBig = (t, cd) => D.ev.some((e, i) => e[3] === 'big' && G[i] > t && G[i] < t + cd);
    const rows = D.ev.map((e, ei) => {
      const [ph, t, name, kind, tank, ci, sq, when] = e, g = G[ei], use = [];
      if (kind === 'tb') {
        const who = String(tank || 'T1').split('·');
        who.forEach(w => {
          const mine = self.filter(x => x.who === w && ready(x, g)).sort((a, b) => b.s[2] - a.s[2]);
          if (mine[0]) { use.push(mine[0]); last.set(id(mine[0]), g); }
          // 다른 탱커의 앙갚음도 탱버에 도움
        });
        if (!jobs || !who.some(w => jobs[w])) use.push({ txt: '(직업별) 큰 생존기' });
        // 힐러: 탱커에게 거는 한 명용 힐업·보호막 (힐러마다 쿨이 돌아온 것 중 긴 쿨 우선, 둘 중 하나만)
        const h = heal1.filter(x => ready(x, g)).sort((a, b) => ((a.s[7] === 'last') - (b.s[7] === 'last')) || (b.s[2] - a.s[2]))[0];
        if (h) { use.push(h); last.set(id(h), g); }
      } else {
        const want = kind === 'big' ? 4 : kind === 'kb' ? 1 : kind === 'stack' ? 2 : 1;
        let pool = party.filter(x => ready(x, g));
        if (kind === 'big') pool.sort((a, b) => b.s[2] - a.s[2]);
        else { pool = pool.filter(x => x.s[2] <= 60 || !nextBig(g, x.s[2])); pool.sort((a, b) => a.s[2] - b.s[2]); }
        const seen = new Set();
        for (const x of pool) { if (use.length >= want) break; if (seen.has(x.k)) continue; seen.add(x.k); use.push(x); last.set(id(x), g); }
        // 힐러 힐업: 센 공격이면 힐러마다 하나씩, 보통 전체 공격·쉐어·넉백이면 한 명만
        const hw = kind === 'big' ? 2 : 1, used = new Set();
        healA.filter(x => ready(x, g) && (kind === 'big' || x.s[2] <= 60 || !nextBig(g, x.s[2]))).sort((a, b) => ((a.s[7] === 'gcd') - (b.s[7] === 'gcd')) || (kind === 'big' ? b.s[2] - a.s[2] : a.s[2] - b.s[2]))
          .forEach(x => { if (used.size >= hw || used.has(x.who)) return; used.add(x.who); use.push(x); last.set(id(x), g); });
      }
      return { ph, ci, sq, t, when, name, kind, use: use.map(x => x.txt ? x : { ph, when, who: x.who, k: x.s[6] || x.k, name: x.s[0], cd: x.s[2], back: t + x.s[2], heal: /^heal/.test(x.s[5]) }), shield: kind === 'big' || kind === 'kb' || kind === 'stack' };
    });
    return { lv, rows, kit: T };
  }

  const KIND = { big: ['아주 센 전체', '#c0392b'], aoe: ['전체', '#d2752b'], kb: ['넉백+피해', '#7b61ff'], stack: ['쉐어', '#2e86c1'], tb: ['탱버', '#2f6fe4'] };
  const dot = r => `<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:22px;height:22px;padding-top:0;line-height:22px;border-radius:50%;background:${RC[r[0]] || '#888'};color:#fff;font-size:9.5px;font-weight:700;flex:none;white-space:nowrap">${esc(r)}</span>`;
  const chip = u => u.txt ? `<span style="font-size:12.5px;color:var(--sub,#6f6c78)">${esc(u.txt)}</span>`
    : `<span title="재사용 ${u.cd}초${u.when ? '' : ` · ${tAt(u.ph, u.back)}부터 다시`}" style="display:inline-flex;align-items:center;gap:5px;padding:2px 9px 2px 2px;border-radius:999px;background:var(--bg,#f6f5f8);font-size:12.5px;font-weight:600;line-height:1.5;white-space:nowrap">${dot(u.who)}${esc(u.name)}<small style="font-weight:500;color:var(--sub,#6f6c78)">${u.cd}초</small></span>`;
  const jobsLabel = jobs => jobs && Object.keys(jobs).length ? '고른 직업 기준' : '기본 구성 H1 백마 · H2 현자 · D1·D2 근딜 · D3 유격 · D4 마딜 기준 — 트라이 일지에 직업을 적으면 그 구성으로 다시 짜 줌';

  function phaseHtml(phId, jobs) {
    const set = setOfPhase(phId); if (!set) return '';
    const P = plan(set, jobs); if (!P) return '';
    const rows = P.rows.filter(r => r.ph === phId); if (!rows.length) return '';
    const body = rows.map(r => {
      const k = KIND[r.kind] || ['', '#888'];
      return `<tr><td style="padding:7px 8px 7px 0;font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--sub,#6f6c78);white-space:nowrap;vertical-align:top">${r.when ? esc(r.when) : '약 ' + tAt(phId, r.t)}</td>
        <td style="padding:7px 8px;vertical-align:top;white-space:nowrap;word-break:keep-all"><b style="font-size:13.5px">${esc(r.name)}</b><br><span style="display:inline-block;margin-top:2px;font-size:11px;font-weight:700;color:${k[1]}">${k[0]}</span></td>
        <td style="padding:7px 0;vertical-align:top"><div style="display:flex;flex-wrap:wrap;gap:5px">${r.use.map(chip).join('') || (r.kind === 'big' ? '<span style="font-size:12.5px;font-weight:700;color:#c0392b">돌아온 파티 경감 없음 → 강한 보호막 + 각자 개인 생존기</span>' : '<span style="font-size:12.5px;color:var(--sub,#6f6c78)">힐로 충분</span>')}${r.shield ? '<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:22px;padding:1.5px 9px 0;border-radius:999px;border:1px dashed var(--line,#dddbe2);font-size:12px;white-space:nowrap">+ 힐러 보호막</span>' : ''}</div></td></tr>`;
    }).join('');
    return `<details class="jam-mit" style="margin-top:10px;background:var(--card,#ececef);border-radius:14px;padding:10px 14px">
      <summary style="cursor:pointer;font-size:14px;font-weight:700">🛡 이 페이즈 외생기 타이밍 <span style="font-weight:500;font-size:12px;color:var(--sub,#6f6c78)">· Lv${P.lv} 기준 · ${rows.length}개</span></summary>
      <p style="margin:8px 0 4px;font-size:12px;color:var(--sub,#6f6c78);line-height:1.5">${esc(jobsLabel(jobs))}. 시각은 보통 클리어 기준 어림값이고, 재사용 시간을 계산해서 그때 쿨이 돌아와 있는 것만 넣음(칩에 마우스를 올리면 다시 쓸 수 있는 시각).${half2(phId, rows[0].t) ? ' <b>후반 시작 = 0:00</b>으로 셈.' : ''}</p>
      <table style="width:100%;border-collapse:collapse">${body}</table></details>`;
  }
  // 공략 점검 기록: 어느 자료와 대조했는지
  const AUDIT = {
    ifex: '극 이프리트 · consolegameswiki 대조(용암 분출 3연속·T2 단발, 말뚝 4→7→13, HP 50/30/10% 지옥의 화염, 사슬 T2+딜러, 분신 가장 왼쪽부터)',
    tiex: '극 타이탄 · consolegameswiki 대조(격진 4회, 감옥 노란 선, 절 알테마식 간수 설명 제거, 10분 소프트 전멸)',
    gaex: '극 가루다 · consolegameswiki 대조(부드러운 깃털=수면 먼저, 저기압 3스택=전멸, 50% 중앙 모이기, P4 안전 구석)',
    mgex: '극 모그 · consolegameswiki 대조(투혼 3중첩, 차단은 5번 타격, 일대일 결투 사슬·죽음의 비·어그로 초기화, 소형 처치 = 전체 메테오)',
    lvex: '극 리바이어선 · consolegameswiki 대조(꼬리치기 나눠 맞기, 사하긴 종류, 그랜드 폴 무거움, 파란 거품 처리)',
    shex: '극 시바 · consolegameswiki 대조(빙하 강타·폭설 추가, 70% 이후 벽 동결, 얼음 병사 60초, 11중첩 전멸, 빙설난무 270°)',
    rmex: '극 라무 · consolegameswiki 대조(피뢰 없으면 번개 충격 즉사, 혼돈 대상 무작위 2명, 심판자 6마리 6시부터 시계)',
    uwu: '절 알테마 · PF 공략(Aether PF Strats) 대조(Z 순서 말뚝, 먼 2명 분출 유도, 열풍 힐러 뒷벽, 타이탄 화살표 자리, 파란 분신 1·3 = 한 칸 / 2·4 = 두 칸)'
  };
  { const H = window.JAM_HW_MIT; if (H && H.AUDIT) Object.assign(AUDIT, H.AUDIT); }
  function kitHtml(set, jobs) {
    const D = EV[set]; if (!D) return '';
    const T = toolsOf(jobs, D.lv), seen = new Set();
    const line = arr => arr.filter(x => { const k = x.s[0]; if (seen.has(k)) return false; seen.add(k); return true; }).map(x => `<span style="white-space:nowrap">${esc(x.s[0])} <small style="color:var(--sub,#6f6c78)">${x.s[2]}초</small></span>`).join(' · ');
    const ok = line(T.ok.filter(x => x.s[5] === 'party')), self = line(T.ok.filter(x => x.s[5] === 'self'));
    seen.clear(); const no = T.bad.filter(x => { if (seen.has(x.s[0])) return false; seen.add(x.s[0]); return true; }).map(x => `<span style="white-space:nowrap">${esc(x.s[0])} <small>Lv${x.s[1]}</small></span>`).join(' · ');
    return `<div style="margin-top:12px;background:var(--card,#ececef);border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.7">
      <b>🛡 Lv${D.lv} 레벨 싱크에서 쓸 수 있는 외생기</b> <span style="font-size:12px;color:var(--sub,#6f6c78)">(${esc(jobsLabel(jobs))})</span><br>
      파티 경감: ${ok || '없음'}<br>탱커 개인: ${self || '없음'}${no ? `<br><span style="color:var(--sub,#6f6c78)">레벨이 모자라 못 쓰는 것: ${no}</span>` : ''}
      <br><span style="font-size:12px;color:var(--sub,#6f6c78)">각 페이즈 제목 아래 「외생기 타이밍」을 펼치면 공격별로 누가 뭘 쓸지 나옴. 3D 재생에서는 그 순간 누를 사람 머리 위에 스킬 아이콘이 뜸.</span></div>`;
  }

  /* ---------- 카드 안 버프·디버프 상자 ---------- */
  const FK = { d: ['디버프', '#c0392b', '#fdecee'], b: ['버프', '#2e9e55', '#e9f7ee'], e: ['적 강화', '#c26a12', '#fdf1e4'], m: ['징표', '#6b4bb0', '#f1ecfb'] };
  // 이 카드에서 외생기를 써야 하는 순간 (페이즈 표와 같은 계산 결과에서 이 카드에 연결된 공격만)
  function cardMit(key, jobs) {
    const [ph, ci] = key.split(':'), set = setOfPhase(ph); if (!set) return '';
    const P = plan(set, jobs); if (!P) return '';
    const rows = P.rows.filter(r => r.ph === ph && r.ci === +ci); if (!rows.length) return '';
    return `<div style="border-left:4px solid #2f6fe4;background:color-mix(in srgb, #e8f0fd 70%, var(--bg,#f6f5f8));border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.5">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;line-height:18px;padding:1.5px 8px 0;font-size:10.5px;font-weight:800;color:#fff;background:#2f6fe4;border-radius:999px;white-space:nowrap;word-break:keep-all">🛡 외생기</span><b style="font-size:14px;color:#2f6fe4">이 카드에서 경감 쓰는 순간</b><span style="color:var(--sub,#6f6c78);font-size:12px">Lv${P.lv} · ${jobs && Object.keys(jobs).length ? '최근 트라이 직업' : '흔한 구성 가정'}</span></div>
      ${rows.map(r => { const k = KIND[r.kind] || ['', '#888']; return `<div style="margin-top:6px"><span style="font-family:'JetBrains Mono',monospace;font-size:11.5px;color:var(--sub,#6f6c78)">${r.when ? esc(r.when) : '약 ' + tAt(ph, r.t)}</span> <b>${esc(r.name)}</b> <span style="font-size:11px;font-weight:700;color:${k[1]}">${k[0]}</span>
        <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:3px">${r.use.map(chip).join('') || (r.kind === 'big' ? '<span style="font-size:12.5px;font-weight:700;color:#c0392b">돌아온 파티 경감 없음 → 강한 보호막 + 각자 개인 생존기</span>' : '<span style="font-size:12.5px;color:var(--sub,#6f6c78)">힐로 충분</span>')}${r.shield ? '<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:22px;padding:1.5px 9px 0;border-radius:999px;border:1px dashed var(--line,#dddbe2);font-size:12px;white-space:nowrap">+ 힐러 보호막</span>' : ''}</div></div>`; }).join('')}</div>`;
  }
  function fxHtml(key, jobs) {
    const L = FX[key] || [], M = cardMit(key, jobs); if (!L.length && !M) return '';
    return `<div class="jam-fx" style="margin-top:12px;display:grid;gap:6px">${M}${L.map(([k, n, who, eff, todo]) => {
      const c = FK[k] || FK.d;
      return `<div style="border-left:4px solid ${c[1]};background:color-mix(in srgb, ${c[2]} 70%, var(--bg,#f6f5f8));border-radius:10px;padding:8px 12px;font-size:13px;line-height:1.5">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;line-height:18px;padding:1.5px 8px 0;font-size:10.5px;font-weight:800;color:#fff;background:${c[1]};border-radius:999px;white-space:nowrap;word-break:keep-all">${c[0]}</span><b style="font-size:14px;color:${c[1]}">${esc(n)}</b><span style="color:var(--sub,#6f6c78);font-size:12.5px">→ ${esc(who)}</span></div>
        <div style="margin-top:2px">${esc(eff)}${todo ? `<br><b>할 일:</b> ${esc(todo)}` : ''}</div></div>`;
    }).join('')}</div>`;
  }
  const fxNames = key => (FX[key] || []).map(x => ({ n: x[1].replace(/\(.*\)$/, '').trim(), k: x[0] })).filter(x => x.n.length >= 2);
  const fxColor = k => (FK[k] || FK.d)[1];

  /* ---------- 공략 순서를 시간순으로 ----------
   * 카드 문장(steps)마다 3D 단계(seqMap)가 붙어 있는데, 문장 순서와 3D 순서가 어긋나면
   * 문장을 따라 넘길 때 2 → 4 → 3 처럼 왔다 갔다 함. 3D 단계 순서대로 문장을 다시 줄 세움(같은 단계끼리는 원래 순서 유지).
   * 문장별 설명(SW)도 같이 옮김. */
  function sortStepsByTime() {
    const J = window.JamNotes; if (!J) return 0;
    const sets = [J.bySet && J.bySet('uwu')].concat(J.sets || []).filter((x, i, a) => x && a.indexOf(x) === i);
    let n = 0;
    sets.forEach(S => (S.PH || []).forEach(ph => ph.cards.forEach((c, ci) => {
      const m = c.seqMap; if (!m || !c.steps || m.length !== c.steps.length) return;
      const ord = c.steps.map((_, i) => i).sort((a, b) => (m[a] - m[b]) || (a - b));
      if (ord.every((v, i) => v === i)) return;
      c.steps = ord.map(i => c.steps[i]); c.seqMap = ord.map(i => m[i]);
      const key = ph.id + ':' + ci, sw = S.SW && S.SW[key];
      if (sw) { const old = Object.assign({}, sw); Object.keys(sw).forEach(k => { if (/^\d+$/.test(k)) delete sw[k]; }); ord.forEach((from, to) => { if (old[from] != null) sw[to] = old[from]; }); }
      n++;
    })));
    return n;
  }
  /* ---------- 같은 순간은 한 페이지로 ----------
   * 3D 단계 중 화면이 전혀 안 바뀌는 단계(이동·시전·보스 이동·어그로·딜 대상·장판 생김/사라짐이 하나도 없이 설명만 있는 단계)는
   * 바로 앞 단계와 같은 순간으로 보고 합침. 장판 등 항목의 단계 번호(sq/gq)와 문장 연결(seqMap)도 같이 옮김. */
  function mergeQuietSteps() {
    const J = window.JamNotes; if (!J) return 0;
    const sets = [J.bySet && J.bySet('uwu')].concat(J.sets || []).filter((x, i, a) => x && a.indexOf(x) === i);
    let n = 0;
    sets.forEach(S => (S.PH || []).forEach(ph => ph.cards.forEach(c => {
      const holder = (c.d || []).find(o => o && o.seq); if (!holder || holder.seq.length < 2) return;
      const seq = holder.seq, items = c.d.filter(o => o !== holder), vis = new Set();
      items.forEach(o => { if (o.sq != null) vis.add(o.sq); if (o.gq != null) vis.add(o.gq); if (o.pass) Object.keys(o.pass).forEach(k => vis.add(+k)); }); // pass = 줄 넘겨받는 단계
      // 설명(s) · 길이(dur) · mvAfter 말고는 아무것도 없는 단계만 합침. 머리 위 징(mk · mkc) · 딜 대상(tg) · 화면 색(tint) · 보스 방향(face) ·
      // 기울기(tilt) · 점프(hop) · 번개(zap) 처럼 화면에 보이는 값이 하나라도 있으면 그 장면이 따로 있어야 보임 (합치면 앞 단계 값만 남아 사라짐)
      const QUIETK = new Set(['s', 'dur', 'mvAfter']);
      const quiet = (f, j) => j > 0 && Object.keys(f).every(k => QUIETK.has(k) || f[k] === undefined) && !vis.has(j + 1);
      const map = [0], out = [];
      seq.forEach((f, j) => {
        if (quiet(f, j) && out.length) { const p = out[out.length - 1]; p.s = (p.s || '') + ' → ' + (f.s || ''); if (f.dur) p.dur = Math.max(p.dur || 0, f.dur); map.push(out.length); n++; }
        else { out.push(Object.assign({}, f)); map.push(out.length); }
      });
      if (out.length === seq.length) return;
      holder.seq = out;
      const m = x => x == null ? x : map[Math.min(x, map.length - 1)];
      items.forEach(o => { if (o.sq != null) o.sq = m(o.sq); if (o.gq != null) o.gq = m(o.gq); if (o.pass) o.pass = Object.fromEntries(Object.entries(o.pass).map(([k, v]) => [m(+k), v])); });
      if (c.seqMap) c.seqMap = c.seqMap.map(v => m(v));
      c._seqRemap = map;
    })));
    return n;
  }
  /* ---------- 같은 시간에 일어나는 카드 둘을 한 장으로 ----------
   * 카드 b 를 카드 a 에 붙이고 b 는 지움. 뒤 카드 번호(키 'ph:번호')는 하나씩 당김: FX·EV·RL(롤별 할 일)·RW·SW·KEY POINT */
  function mergeCards(phId, a, b, title, mapTo) {
    const J = window.JamNotes; if (!J) return;
    const set = [J.bySet && J.bySet('uwu')].concat(J.sets || []).find(s => s && s.PH.some(p => p.id === phId)); if (!set) return;
    const ph = set.PH.find(p => p.id === phId), ca = ph.cards[a], cb = ph.cards[b]; if (!ca || !cb || ca._merged) return;
    const n0 = (ca.steps || []).length, K = i => phId + ':' + i;
    ca.h = title || (ca.h + ' + ' + cb.h); ca.en = [ca.en, cb.en].filter(Boolean).join(' + ');
    ca.steps = (ca.steps || []).concat(cb.steps || []);
    if (ca.seqMap) ca.seqMap = ca.seqMap.concat((cb.steps || []).map(() => mapTo || 1));
    if (cb.tip) ca.tip = ca.tip ? ca.tip + ' ' + cb.tip : cb.tip;
    const join = (x, y) => !x ? y : !y || x === y ? x : x + ' · ' + y;
    if (set.RL && set.RL[phId]) { const A = set.RL[phId][a], B = set.RL[phId][b]; if (A && B) set.RL[phId][a] = A.map((r, i) => [join(r[0], B[i] && B[i][0]), join(r[1], B[i] && B[i][1])]); set.RL[phId].splice(b, 1); }
    const shift = (M, merge) => { if (!M) return; if (M[K(b)]) { M[K(a)] = merge(M[K(a)], M[K(b)]); } const n = ph.cards.length; for (let i = b; i < n; i++) { if (i + 1 < n && M[K(i + 1)] !== undefined) M[K(i)] = M[K(i + 1)]; else delete M[K(i)]; } };
    shift(set.RW, (x, y) => { const o = Object.assign({}, x || {}); Object.entries(y || {}).forEach(([r, t]) => { o[r] = join(o[r], t); }); return o; });
    shift(set.SW, (x, y) => { const o = Object.assign({}, x || {}); Object.entries(y || {}).forEach(([i, t]) => { o[+i + n0] = t; }); return o; });
    shift(FX, (x, y) => (x || []).concat((y || []).filter(r => !(x || []).some(q => q[1] === r[1]))));
    Object.values(EV).forEach(r => (r.ev || []).forEach(e => { if (e[0] !== phId) return; if (e[5] === b) e[5] = a; else if (e[5] > b) e[5]--; }));
    const kp = J.keyPoint; // KEY POINT: 번호가 당겨진 만큼 옛 번호로 찾기
    J.keyPoint = k => { const [p, i] = String(k).split(':'); if (p !== phId) return kp.call(J, k); const ci = +i; if (ci === a) { const x = kp.call(J, K(a)), y = kp.call(J, K(b)); return x && y ? [x[0] + ' + ' + y[0], x[1] + ' · ' + y[1]] : x || y; } return kp.call(J, ci >= b ? K(ci + 1) : k); };
    ph.cards.splice(b, 1); ca._merged = 1;
  }
  // 극 이프리트 P2: 말뚝 7개와 염옥의 사슬은 같은 시간 → 한 장 (사슬 설명은 3D 2단계로)
  mergeCards('ifex2', 0, 1, '말뚝 7개 + 염옥의 사슬 · 남동쪽부터 시계 방향', 2);
  const MERGED = mergeQuietSteps();
  const SORTED = sortStepsByTime();

  /* 3D 재생용: 이 카드의 seq 단계(1부터) → 그때 누를 외생기 [{who, k(아이콘 파일), name, at}]
   * 이벤트에 단계 번호(7번째 값)가 없으면 공격 이름과 가장 잘 맞는 시전(cast) 단계, 없으면 첫 시전 단계 */
  function mitSteps(key, seq, jobs) {
    const [ph, ci] = key.split(':'), set = setOfPhase(ph); if (!set || !seq || !seq.length) return {};
    const P = plan(set, jobs); if (!P) return {};
    const out = {}, t0 = {}, words = n => String(n).replace(/\(.*?\)/g, ' ').split(/[\s·+→,]+/).filter(w => w.length >= 2);
    P.rows.filter(r => r.ph === ph && r.ci === +ci).forEach(r => {
      const cc = (() => { const J = window.JamNotes; const S = J && [J.bySet && J.bySet('uwu')].concat(J.sets || []).find(x => x && x.PH.some(p => p.id === ph)); const P = S && S.PH.find(p => p.id === ph); return P && P.cards[+ci]; })();
      let at = r.sq && cc && cc._seqRemap ? cc._seqRemap[r.sq] : r.sq;
      if (!at) { const ws = words(r.name); let best = 0, bi = 0;
        seq.forEach((f, i) => { const txt = (f.cast || '') + ' ' + (f.s || ''); const sc = ws.filter(w => txt.includes(w)).length * 2 + (f.cast ? 1 : 0); if (sc > best) { best = sc; bi = i + 1; } });
        at = bi || 1; }
      if (t0[at] == null) t0[at] = r.t; if (r.t > t0[at] + 12) return; // 같은 장면에 몇 분 뒤의 같은 기술까지 쌓이지 않게: 처음 것(12초 안)만 3D 에 · 나머지는 표에
      r.use.filter(u => !u.txt).forEach(u => (out[at] = out[at] || []).push({ who: u.who, k: u.k, name: u.name, at: r.name }));
    });
    return out;
  }

  /* ---------- 공략 문장 → 핵심 한 줄 + 점 목록 ----------
   * 첫 문장(또는 '기믹 이름:' 앞)을 핵심으로, 나머지 문장을 목록으로. 굵게·강조 태그가 잘려도 짝을 맞춤 */
  function fixTags(h) {
    let o = (h.match(/<b>/g) || []).length - (h.match(/<\/b>/g) || []).length;
    while (o > 0) { h += '</b>'; o--; } while (o < 0) { h = '<b>' + h; o++; }
    let so = (h.match(/<span class="hl">/g) || []).length - (h.match(/<\/span>/g) || []).length;
    while (so > 0) { h += '</span>'; so--; } while (so < 0) { h = '<span class="hl">' + h; so++; }
    return h.trim();
  }
  const plainLen = h => h.replace(/<[^>]+>/g, '').length;
  // 줄 앞 [기술] = 보스가 그 기술을 씀 · [기술 전조] = 그 기술 오기 전 자리 잡기 → tag/kd 로 따로 돌려줌
  function splitStep(html) {
    let tag = null, kd = null; const tm = String(html).match(/^\s*\[([^\]]+)\]\s*/);
    if (tm) { tag = tm[1].replace(/\s*(전조|대비)$/, ''); kd = /(전조|대비)$/.test(tm[1]) ? 'prep' : 'cast'; html = String(html).slice(tm[0].length); }
    let parts = String(html).split(/(?<=[.!?])\s+(?=\S)/).map(x => x.trim()).filter(Boolean);
    let head = parts.shift() || '';
    let ci = -1; for (let i = 0, dp = 0; i < head.length; i++) { const ch = head[i]; if (ch === '(' || ch === '（') dp++; else if (ch === ')' || ch === '）') dp = Math.max(0, dp - 1); else if (ch === ':' && !dp) { ci = i; break; } }
    if (ci > 0 && plainLen(head.slice(0, ci)) <= 26) { const after = head.slice(ci + 1).trim(); head = head.slice(0, ci); if (after) parts.unshift(after); }
    else if (plainLen(head) > 52 && head.includes('→')) { const k = head.indexOf('→'); parts.unshift(head.slice(k + 1).trim()); head = head.slice(0, k).trim(); }
    const dot = h => h.replace(/\.((?:\s*<\/[^>]+>)*)\s*$/, '$1');
    head = dot(fixTags(head));
    return { tag, kd, head: head.replace(/<\/?b>/g, ''), items: parts.map(x => dot(fixTags(x))).filter(x => plainLen(x) > 0) };
  }

  /* 공략 설명 한 줄에서 중요한 부분을 굵게: 역할(T1·H2·D3), 숫자+단위(5m·9겹·60초), 위험(즉사·전멸·넉백), 꼭·절대·반드시 뒤 한 마디 */
  const EM_RE = /(\b(?:T[12]|H[12]|D[1-4]|MT|ST)\b|\d+(?:[.~]\d+)?\s?(?:m|초|겹|번째|번|명|개|%|연타|회|발|시(?:\s?반)?)(?![a-z])|즉사|전멸|넉백|큰 피해|두 번 맞|(?:꼭|절대|반드시|절대로)\s+\S+)/g;
  window.JamEm = t => String(t).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])).replace(EM_RE, '<b>$1</b>');
  window.JamMit = { sorted: SORTED, merged: MERGED, mitSteps, splitStep, fx: k => FX[k] || [], fxHtml, fxNames, fxColor, phaseHtml, kitHtml, plan, setOfPhase, _FX: FX, _EV: EV };
})();
