export const meta = {
  name: 'new-raid',
  description: '새 레이드·토벌전 공략을 조사→기술표→뼈대→페이즈별 작성→검사기 반복→사진 검증 순서로 만듦 (배포 안 함)',
  whenToUse: '새 공략(레이드·극·절·연합)을 처음부터 만들 때. args: { name: "한글 공식 이름", key: "열쇠", lv: 숫자, file: "notes-xx-yy.js", savage: true/false, en: "english name" }',
  phases: [
    { title: '조사', detail: '한섭 영상 · 해외 영상 · 위키/게임 데이터 세 방향' },
    { title: '기술표', detail: '세 조사를 한 표로 합침' },
    { title: '뼈대', detail: '파일 · 페이즈 · 카드 제목 · 등록' },
    { title: '작성', detail: '페이즈마다 글 + 3D' },
    { title: '검사', detail: 'guide-lint 오류 0 · 글 꼴 0 될 때까지' },
    { title: '사진 검증', detail: '카드마다 단계 사진을 보고 글과 대조' },
    { title: '다시보기', detail: '하드 콘텐츠: 장판 모양 대조(replay-shapes) · 기록 있으면 채점(replay-audit)' },
    { title: '마무리', detail: '빠진 기술 찾기 + 보고' },
  ],
}

const A = args || {}
if (!A.name || !A.key || !A.file) throw new Error('args 에 name · key · file 이 필요해요 (예: { name: "…", key: "xxx1", file: "notes-xx-yy.js", lv: 100 })')

const REPO = '/home/user/FFXIV_JAMKEON'
const COMMON = `
저장소: ${REPO} (정적 사이트 · 일반 JS). 먼저 docs/NEW-RAID.md · docs/GUIDE-LESSONS.md · GUIDE-RULES.md 를 끝까지 읽고 그대로 따른다 (GUIDE-LESSONS 는 전수점검에서 반복된 실수 목록이라 특히 중요).
대상 공략: 「${A.name}」${A.savage ? ' (영웅)' : ''} · 영문 「${A.en || ''}」 · 열쇠 ${A.key} · 레벨 ${A.lv || '?'} · 파일 ${A.file}
반드시 지킬 것:
- git commit · push · 브랜치 변경 금지. 서버(8765)를 켜거나 끄지 않는다 (이미 떠 있으면 그대로 씀; 안 떠 있으면 사진 단계는 건너뛰고 보고).
- arena3d.js(엔진)는 고치지 않는다. 필요한 효과가 없으면 데이터로 가장 가깝게 하고 「엔진 바람」으로 보고.
- 지어내지 않는다. 확인 못 한 것은 audit 에 「확인 못 함」으로 남긴다.
- 설명 글(h · cap · steps · 설명 줄)에는 사이트 이름(인벤 · 위키 · 유튜브 등)을 쓰지 않는다. 출처는 SRC · audit 에만.
- 말투: 쉬운 반말, 비속어 · 인터넷 속어 · 이모티콘 금지. 플레이어 실명 금지.
- 비공개 저장소 survival_diary_data 는 읽지 않는다.
- 내려받는 자료는 스크래치 폴더 안 새 폴더에 두고, 그 자료를 읽는 Python 은 -I 로 실행. User-Agent 는 "Mozilla/5.0" 만 쓰고 사용자 · 저장소 정보는 보내지 않는다. 유튜브는 자막만, 로그인 쿠키 금지.
`

const SKILLS = { type: 'object', properties: {
  sources: { type: 'array', items: { type: 'string' } },
  skills: { type: 'array', items: { type: 'object', properties: {
    floor: { type: 'string' }, phase: { type: 'string' }, order: { type: 'number' },
    ko: { type: 'string' }, en: { type: 'string' }, kind: { type: 'string' },
    what: { type: 'string' }, how: { type: 'string' }, kr_call: { type: 'string' } },
    required: ['ko', 'what'] } },
  notes: { type: 'string' } }, required: ['skills'] }

phase('조사')
const research = await parallel([
  () => agent(`${COMMON}\n할 일: 한섭(한국어) 유튜브 공략 영상 2개 이상의 자막을 받아 읽고, 기술 순서 · 한국 파티가 부르는 이름 · 징 · 자리 · 처리법을 정리해 돌려줘. kr_call 에 한국식 부르는 법.`, { label: '조사:한섭 영상', phase: '조사', schema: SKILLS }),
  () => agent(`${COMMON}\n할 일: 해외(영어/일본어) 공략 영상 2개 이상의 자막 · 챕터를 읽고 기술 순서 · 처리법 · 타이밍을 정리해 돌려줘.`, { label: '조사:해외 영상', phase: '조사', schema: SKILLS }),
  () => agent(`${COMMON}\n할 일: 위키 기술표(타임라인 · 기술 효과)와 한섭 게임 데이터의 한글 기술 이름을 찾아 기술마다 ko(한섭 공식 이름) · en · kind(전체/탱버/산개/뭉치기/장판/대상지정/디버프/쫄) · what 을 정리해 돌려줘.`, { label: '조사:위키·게임 데이터', phase: '조사', schema: SKILLS }),
])
const R = research.filter(Boolean)
log(`조사 ${R.length}/3 방향 완료 · 기술 ${R.reduce((n, r) => n + (r.skills || []).length, 0)}줄`)

phase('기술표')
const TABLE = { type: 'object', properties: {
  floors: { type: 'array', items: { type: 'object', properties: {
    name: { type: 'string' }, phases: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, name: { type: 'string' },
      cards: { type: 'array', items: { type: 'object', properties: { h: { type: 'string' }, skills: { type: 'array', items: { type: 'string' } } }, required: ['h', 'skills'] } } },
      required: ['id', 'name', 'cards'] } } }, required: ['name', 'phases'] } },
  marks: { type: 'string' }, conflicts: { type: 'string' }, sources: { type: 'array', items: { type: 'string' } } },
  required: ['floors'] }
const table = await agent(`${COMMON}\n세 방향 조사 결과를 하나의 기술표로 합쳐. 이름은 한섭 게임 데이터 이름 기준, 자리 · 징은 한섭 영상 기준. 자료끼리 다르면 최근 · 다수 쪽, 끝까지 갈리면 안전한 방법을 고르고 conflicts 에 적어.
층 → 페이즈(id 는 ${A.key} 를 바탕으로 영문 소문자+숫자, 사이트 전체에서 겹치지 않게: grep 으로 확인) → 카드(제목 h + 그 카드가 다루는 기술 이름 목록).
첫 페이즈 첫 카드는 「준비 · 추천 징」. 모든 기술이 어느 카드엔가 들어가야 함.
조사 결과:\n${JSON.stringify(R)}`, { label: '기술표', phase: '기술표', schema: TABLE })
if (!table) throw new Error('기술표를 못 만들었어요')
const PHS = table.floors.flatMap(f => f.phases.map(p => ({ floor: f.name, ...p })))
log(`페이즈 ${PHS.length}개 · 카드 ${PHS.reduce((n, p) => n + p.cards.length, 0)}장`)

phase('뼈대')
await agent(`${COMMON}\n할 일: tools/templates/notes-new.js 를 복사해 ${REPO}/${A.file} 를 만들고, 아래 기술표대로 H.add(층마다 하나 또는 일반/영웅 하나) · PH · 페이즈 id/이름/wake · 카드 제목(h)만 채운다 (steps/seq 는 빈 칸으로 두지 말고 TODO 한 줄 + 장면 하나로 임시).
그리고 docs/NEW-RAID.md 「6. 등록할 곳」 을 처리: index.html 에 script 태그(다른 notes 와 같은 ?v= 버전), 설명 줄 파일(notes-say-*)에 빈 열쇠 자리, 보스 모델이 없으면 models3d-raid.js 에 간단한 모델, 난이도 별표는 근거가 확실할 때만(아니면 보고에 「별표 미정」).
node --check 로 확인. 기술표:\n${JSON.stringify(table)}`, { label: '뼈대', phase: '뼈대' })

phase('작성')
// 같은 파일을 고치므로 페이즈는 차례대로
const written = []
for (const ph of PHS) {
  const r = await agent(`${COMMON}\n할 일: ${A.file} 의 페이즈 「${ph.id} · ${ph.name}」(${ph.floor}) 카드를 완성한다 — 다른 페이즈는 건드리지 않는다.
카드마다: steps(「[키워드] 머리: 설명」, 기술 두 번이면 두 줄, 롤 콕 집기) · cap · 필요한 곳만 sw(왜?) · kp · seq(줄마다 장면, 눈에 보이는 변화) · seqMap · d(보스 · 몹 · 장판 · 물건, sq/gq 로 글 순서대로 등장/퇴장) · start(앞 카드 끝 자리와 이어지게).
설명 줄 파일(notes-say-*)에 '${ph.id}:카드번호' 로 줄마다 이야기식 설명.
이 페이즈 카드 계획: ${JSON.stringify(ph.cards)}\n조사 결과(참고): ${JSON.stringify(R)}
끝나면 node --check ${A.file} 와 node tools/guide-lint.js ${A.key} 를 돌려 이 페이즈 오류를 0 으로. 바꾼 카드 수와 남은 경고를 짧게 돌려줘.`, { label: `작성:${ph.id}`, phase: '작성' })
  written.push({ id: ph.id, r })
}

phase('검사')
const LINT = { type: 'object', properties: { errors: { type: 'number' }, style: { type: 'number' }, warnings: { type: 'number' }, fixed: { type: 'string' }, left: { type: 'string' } }, required: ['errors', 'style'] }
let lint = null
for (let round = 1; round <= 3; round++) {
  lint = await agent(`${COMMON}\n할 일: node tools/guide-lint.js ${A.key} 를 돌리고 ✖ 오류와 · 글 꼴을 모두 고친다. ⚠ 경고는 하나씩 보고 진짜 문제면 고치고, 의도한 것이면 left 에 이유를 적는다 (docs/GUIDE-LESSONS.md 3장 「오해하지 말 것」 참고). 고친 뒤 다시 돌려 마지막 숫자를 errors/style/warnings 로 돌려줘.`, { label: `검사:${round}회`, phase: '검사', schema: LINT })
  log(`검사 ${round}회: 오류 ${lint && lint.errors} · 글 꼴 ${lint && lint.style} · 경고 ${lint && lint.warnings}`)
  if (lint && !lint.errors && !lint.style) break
}

phase('사진 검증')
const shots = []
for (const ph of PHS) {
  const r = await agent(`${COMMON}\n할 일: 페이즈 ${ph.id} 의 카드마다 node tools/guide-shot.js ${A.key} ${ph.id} <카드번호> <스크래치 폴더>/${A.key}/${ph.id}-<카드번호> 로 단계 사진을 찍고 Read 로 하나씩 본다 (사진은 저장소 밖에).
docs/GUIDE-LESSONS.md 1~2장의 항목을 체크리스트로 삼아 글과 장면이 다른 곳(물건이 먼저 서 있음 · 끝난 장판이 남음 · 글에 있는 물건이 없음 · 모양 낱말 ≠ 장판 · 줄이 좌표에 묶임 · 넉백이 걷기로 · 장판/보스 몸 관통 · 위험 장판 안에 섬 · 징 색 · 보스 방향 · 너무 작음 · 이름표 겹침 · 이어 재생 시 순간이동/개수 바뀜)을 ${A.file} 데이터로 고친다. 고친 카드는 다시 찍어 확인.
마지막에 node tools/guide-run.js ${A.key} 로 콘솔 오류 0 확인. 고친 것 · 남은 것 · 엔진 바람을 짧게 돌려줘.`, { label: `사진:${ph.id}`, phase: '사진 검증' })
  shots.push({ id: ph.id, r })
}

phase('다시보기')
const replay = await agent(`${COMMON}\n할 일: 다시보기 준비 (CLAUDE.md 「다시보기」 규칙 · 하드 콘텐츠는 빠짐없이).
1) node tools/replay-shapes.js ${A.key} 를 돌려 기술마다 게임 데이터 · 공략 카드 · 다시보기 장판 모양이 같은지 본다. 어긋난 것은 다시보기 쪽 규칙(replay.js 의 이름 표 · 모양표)이나 카드 중 틀린 쪽을 근거를 대고 고친다. 어긋남 0 될 때까지.
2) 전투 기록 폴더가 주어졌을 때만(사람이 허락한 경우) node tools/replay-audit.js 로 채점 — 기록은 비공개, 결과에 플레이어 이름 금지.
고친 것 · 남은 어긋남(이유) 을 짧게 돌려줘.`, { label: '다시보기', phase: '다시보기' })

phase('마무리')
const final = await agent(`${COMMON}\n할 일: 완성도 점검.
1) 기술표의 모든 기술이 카드 steps 에 나오는지 하나씩 대조 → 빠진 것은 알맞은 카드에 줄을 더해 채움.
2) node tools/guide-lint.js ${A.key} · node tools/guide-run.js ${A.key} · node --check ${A.file} 최종 결과.
3) docs/NEW-RAID.md 「6. 등록할 곳」 중 안 된 것.
사람에게 보여 줄 보고를 한국어 반말로: 만든 페이즈/카드 수 · 검사 결과 숫자 · 확인 못 한 사실 · 엔진 바람 · 사람이 정할 것(별표 등). 배포는 하지 않는다.
기술표: ${JSON.stringify(table)}`, { label: '마무리', phase: '마무리' })

return { table: { phases: PHS.length, conflicts: table.conflicts || '' }, lint, written, shots, replay, final }
