# 계정 서버 (Cloudflare Workers + D1)

사이트에 로그인 · 가입 신청 · 탭별 권한을 붙이는 작은 서버예요. 무료 요금제로 충분해요.

- 사이트 파일은 지금처럼 GitHub Pages 에 있어요. 이 서버는 「누가 들어올 수 있나 · 무엇을 볼 수 있나」만 맡아요.
- `auth.js` 맨 위 `AUTH_URL` 이 비어 있으면 사이트는 **지금과 똑같이** 예전 방문자 비밀번호 화면으로 동작해요.
  주소를 넣고 배포하는 순간부터 로그인 화면으로 바뀌어요.

## 먼저 알아 두세요 (솔직한 한계)

- 이건 **대문 잠금**이에요. 공략 파일(`notes-*.js` 같은 정적 파일)은 주소를 아는 사람이면 여전히 받을 수 있어요.
- 공격대 기록은 **공대마다 다른 열쇠**로 암호화해서 올라가요. 이 서버는 그 사람이 속한 공대의 열쇠만 내려줘요
  (주인은 전부). 공대 열쇠는 비밀값 `SQUAD_SEED` 에서 공대 id 로 계산해요(HMAC-SHA256) — 새 비밀값은 이것 하나예요.
- 한 번 받아 간 열쇠는 그 사람 브라우저에 남아요. 완전히 막으려면 `SQUAD_SEED` 를 바꾸고 다시 옮기기를 해야 해요 (아래 「열쇠 바꾸기」).
- 같은 공대 안에서는 전투 원본(누가 어떤 기술을 썼는지)이 다 들어 있어서, 개발자 도구를 다룰 줄 아는 공대원은
  다른 사람 점수를 직접 계산할 수 있어요. 「공대원은 내 점수만」은 **화면**에서 가리는 거예요.
- 숨김 · 보기 · 쓰기는 사이트 **화면**에 적용돼요. 사이트 파일을 실제로 저장하는 일(공격대에 담기 · 사진 올리기)은
  지금처럼 「관리자(GitHub)」 연결이 따로 필요해요.

## 준비물

- Cloudflare 계정 (무료)
- 내 컴퓨터에 Node.js 18 이상 → 터미널에서 이 `worker` 폴더로 이동

```
cd worker
npx wrangler login          # 브라우저가 열리면 Cloudflare 로그인
```

## 1. D1 데이터베이스 만들기

```
npx wrangler d1 create jamkeon-auth
```

출력에 나오는 `database_id` 를 복사해요.

```
cp wrangler.toml.example wrangler.toml
```

`wrangler.toml` 을 열어 `database_id = "..."` 에 붙여 넣어요. (`wrangler.toml` 은 저장소에 안 올라가요)

## 2. 표 만들기 (schema.sql 적용)

```
npx wrangler d1 execute jamkeon-auth --remote --file=schema.sql
```

## 3. 비밀값 넣기

값은 화면에 안 보이게 물어봐요. 코드나 채팅에 적지 마세요.

```
npx wrangler secret put SESSION_SECRET
```
→ 긴 무작위 문자열 (예: 터미널에서 `node -e "console.log(crypto.randomUUID()+crypto.randomUUID())"` 로 만든 값). 바꾸면 모두 다시 로그인해야 해요.

```
npx wrangler secret put OWNER_SETUP_CODE
```
→ 첫 운영자(주인) 가입에 쓸 코드. 아무도 모르는 문장으로. 주인 계정을 만든 뒤 지워도 돼요 (5번).

```
npx wrangler secret put SQUAD_KEY
```
→ **예전 공용** 공격대 기록 열쇠 (base64). 주인만 받아서, 예전 파일을 공대별 열쇠로 옮길 때 써요. 얻는 법:
1. 예전 방식으로 방문자 비밀번호를 넣어 들어가 본 **내 브라우저**에서 사이트를 열어요 (아직 `AUTH_URL` 을 넣기 전).
2. 개발자 도구(F12) → Console 에 `localStorage.getItem('jamkeon.visitorKey')` 를 치면 나오는 글자(따옴표 안쪽)가 그 값이에요.
3. 그 값을 위 명령에 붙여 넣어요. 다른 데는 붙여 넣지 마세요.

```
npx wrangler secret put SQUAD_SEED
```
→ 공대별 열쇠의 씨앗. 16글자 이상 무작위 문자열 (`SESSION_SECRET` 과 같은 방법으로 만든 **다른** 값).
예전 `SQUAD_KEY` 는 예전 방문자 모두가 받아 간 열쇠라 씨앗으로 쓰지 않아요. 이 값이 없으면 공대 열쇠를 안 내려줘요.

## 4. 배포

```
npx wrangler deploy
```

끝나면 `https://jamkeon-auth.<내이름>.workers.dev` 같은 주소가 나와요.
확인: 브라우저에서 `그주소/api/me` 를 열면 `{"error":"login",...}` 이 보이면 정상이에요.

## 5. 사이트에 주소 넣기 · 첫 주인 계정

1. 저장소의 `auth.js` 맨 위 `const AUTH_URL = '';` 따옴표 안에 4번 주소를 넣어요 (끝에 `/` 없이).
2. 사이트를 배포해요 (gh-pages). 이제 로그인 화면이 나와요.
3. 「가입 신청」 → 닉네임 · 서버 · 비밀번호 → 「운영자 코드가 있어요」를 펼쳐 `OWNER_SETUP_CODE` 를 넣고 신청 → 바로 주인으로 들어와요.
4. (권장) 코드를 지워요: `npx wrangler secret delete OWNER_SETUP_CODE`
5. 입구 오른쪽 위 내 이름 → 「관리」에서 가입 대기 수락 · 권한 표 · 사람별 · 기록 범위를 다뤄요.
   회초리 › 설정 맨 위에도 「관리」 · 「로그아웃」이 있어요.

되돌리기: `AUTH_URL` 을 다시 비우고 배포하면 예전 방문자 비밀번호 화면으로 돌아가요.

## 보안 메모

- 비밀번호: PBKDF2-SHA256, 사람마다 다른 16바이트 salt, **30,000회** 반복.
  무료 요금제의 요청당 CPU 10ms 안에 들어가게 고른 값이에요 (100,000회는 약 20ms 라 무료에선 가끔 실패할 수 있어요).
  유료 요금제라면 `wrangler.toml` 의 `[vars]` 에 `PBKDF2_ITER = "100000"` (Workers 최대값). 반복 횟수는 사람마다 저장돼서 바꿔도 옛 비밀번호가 그대로 맞고, 다음에 비밀번호를 바꿀 때 새 값이 적용돼요.
- 비교는 일정 시간 비교, 없는 닉네임도 같은 시간이 걸리게 계산해요.
- 로그인 표: `SESSION_SECRET` 으로 HMAC 서명, 30일. 요청마다 확인하고, 정지 · 비밀번호 초기화를 하면 그 사람의 옛 로그인은 바로 무효예요.
- 시도 제한: 같은 IP 로그인 실패 20번 / 같은 닉네임 8번이면 15분, 같은 IP 가입 신청 5번이면 1시간 막아요.
- CORS: `https://froggy789.github.io` 와 `localhost` 만. 다른 주소가 필요하면 `EXTRA_ORIGINS`.
- 역할: **주인**(전부) · **수호자**(수락하면 기본 · 공략 · 장터) · 공대마다 **공대원 / 공대장**.
  한 사람이 여러 공대에 서로 다른 역할로 들어갈 수 있어요 (`users.squads` = `{"공대id":"member"|"lead"}`).
  공대장과 공대원은 점수 보기(공대장: 공대 사람 전부 · 공대원: 내 점수만)와 전략게시판 쓰기만 달라요.
- 공대에 전투를 담는 일은 주인만 해요. 「가입 수락 · 권한 표」는 기본이 숨김이라 처음엔 주인만 관리 화면을 써요.

## 예전 계정 서버에서 올리기 (공대별 역할 · 공대별 열쇠)

1. D1 Console 에 `migrate-2-squads.sql` 내용을 붙여 넣고 실행해요 (예전 운영진 · 공대원 → 수호자, 공대 소속 없음 · 주인은 그대로).
   `duplicate column name: squads` 라고 나오면 이미 해 둔 거라 넘어가면 돼요.
2. 이어서 `migrate-3-raid-name.sql` 을 실행해요 (계정 표에 「공대 안 이름」 칸 추가). 이 칸이 없어도 서버는 돌지만 이름 저장만 안 돼요.
3. 새 `src/index.js` 로 배포하고 `SQUAD_SEED` 비밀값을 넣어요.
4. 새 사이트를 바로 올려요. 서버와 사이트 중 한쪽만 새것인 동안에는 공대 사람들에게 공격대 기록이 안 보여요 (점수가 새는 일은 없어요).
5. 주인 계정으로 사이트 → 관리 › 안내 → 「공대별 열쇠로 옮기기」. 「관리자(GitHub)」 연결이 필요하고, 중간에 끊겨도 다시 누르면 이어서 해요.
6. 관리 › 사람별에서 사람마다 공대 소속(공대원 / 공대장)을 정하고, 닉네임과 전투 기록 속 이름이 다른 사람은 「공대 안 이름」을 적어요.
   공대원은 이 이름(비어 있으면 닉네임)과 같은 사람의 점수만 봐요.

## 열쇠 바꾸기 (선택)

`SQUAD_SEED` 를 바꾸면 모든 공대 열쇠가 바뀌어요. 바꾼 뒤 주인이 「공격대」 탭 전체 보기에서 「공대별로 다시 올리기」를 한 번 누르면
새 열쇠로 다시 올라가요 (이미 받아 간 예전 열쇠로는 새 파일을 못 풀어요. 저장소 기록에 남은 예전 암호문은 그대로예요).

## 채집 도우미 권한 추가 (2026-12)

권한 표에 「채집 도우미」 묶음이 새로 생겼어요: 시간제 채집(지금·곧 · 전체 목록 · 즐겨찾기) · 내 알람 · 낚시 도감 · 크리스탈 루트.
기본값은 세 역할 모두 「보기」예요.

- **DB 는 바꿀 것이 없어요** (마이그레이션 SQL 없음). 저장된 권한 표 · 사람별 칸에 새 키가 없으면 서버가 코드의 기본값(보기)을 채워 줘요.
- 할 일은 Worker 다시 올리기 하나예요:
  ```
  cd worker
  npx wrangler deploy
  ```
- 올린 뒤 관리 › 권한 표에 「채집 도우미」 줄이 보여요. 숨김으로 바꾸면 입구 카드 · 메뉴 · 탭이 사라지고, 「내 알람」을 숨기면 🔔 · ⏰ 알람 버튼도 숨고 알람이 울리지 않아요.
- 다시 올리기 전에도 사이트는 지금처럼 채집 도우미를 보여 줘요 (서버 표에 칸이 없으면 「보기」로 쳐요).

## 서버 API (참고)

| 주소 | 하는 일 |
|---|---|
| `POST /api/signup` | 가입 신청 `{nick, server, password, memo?, setup_code?}` |
| `POST /api/login` | 로그인 `{nick, server, password}` |
| `GET /api/me` | 나 · 권한 표 · 기록 범위 · 내 공대 · 내 공대 열쇠만 (주인: 전부 + 예전 열쇠) |
| `POST /api/password` | 비밀번호 바꾸기 `{old, password}` |
| `GET/PUT /api/prefs` | 장터 직업 레벨 `{levels:{목수:90,...}, asked}` |
| `GET /api/admin/pending` · `POST /api/admin/approve` · `POST /api/admin/reject` | 가입 대기 |
| `GET /api/admin/users` · `GET /api/admin/user?id=` | 사람 목록 · 한 사람 |
| `GET/PUT /api/admin/roles` | 역할 기본값 · 기록 범위 |
| `PUT /api/admin/overrides` · `POST /api/admin/squads` | 사람별 권한 · 공대 소속 `{id, squads:{공대id:'member'\|'lead'}}` |
| `POST /api/admin/raid-name` | 공대 안 이름 `{id, name}` (빈 글자 = 닉네임으로 찾기 · 30자까지) |
| `PUT /api/admin/groups` | (주인) 공대 목록 맞추기 `{groups:[{id,name}]}` → 공대 열쇠 |
| `POST /api/admin/suspend` · `POST /api/admin/reset-password` | 정지 · 비밀번호 초기화(임시 비밀번호 한 번) |

## 로컬 시험

```
cd worker
npm test        # node:sqlite 로 D1 흉내 → 가입 · 수락 · 로그인 · 권한 · 정지 · 시도 제한 · 공대 열쇠 · 역할 옮기기 · 공대 안 이름 (100개)
```
