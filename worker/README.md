# 계정 서버 (Cloudflare Workers + D1)

사이트에 로그인 · 가입 신청 · 탭별 권한을 붙이는 작은 서버예요. 무료 요금제로 충분해요.

- 사이트 파일은 지금처럼 GitHub Pages 에 있어요. 이 서버는 「누가 들어올 수 있나 · 무엇을 볼 수 있나」만 맡아요.
- `auth.js` 맨 위 `AUTH_URL` 이 비어 있으면 사이트는 **지금과 똑같이** 예전 방문자 비밀번호 화면으로 동작해요.
  주소를 넣고 배포하는 순간부터 로그인 화면으로 바뀌어요.

## 먼저 알아 두세요 (솔직한 한계)

- 이건 **대문 잠금**이에요. 공략 파일(`notes-*.js` 같은 정적 파일)은 주소를 아는 사람이면 여전히 받을 수 있어요.
- 공격대 기록은 지금처럼 **암호문**으로만 올라가요. 그 열쇠는 이 서버가 「공격대」를 볼 수 있는 사람에게만 내려줘요.
  한 번 받아 간 열쇠를 완전히 막으려면 열쇠를 새로 바꿔야 해요 (아래 「열쇠 바꾸기」).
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
→ 공격대 기록 열쇠 (base64). 얻는 법:
1. 예전 방식으로 방문자 비밀번호를 넣어 들어가 본 **내 브라우저**에서 사이트를 열어요 (아직 `AUTH_URL` 을 넣기 전).
2. 개발자 도구(F12) → Console 에 `localStorage.getItem('jamkeon.visitorKey')` 를 치면 나오는 글자(따옴표 안쪽)가 그 값이에요.
3. 그 값을 위 명령에 붙여 넣어요. 다른 데는 붙여 넣지 마세요.

## 4. 배포

```
npx wrangler deploy
```

끝나면 `https://jamkeon-auth.<내이름>.workers.dev` 같은 주소가 나와요.
확인: 브라우저에서 `그주소/api/me` 를 열면 `{"error":"login",...}` 이 보이면 정상이에요.

## 5. 사이트에 주소 넣기 · 첫 주인 계정

1. 저장소의 `auth.js` 맨 위 `const AUTH_URL = '';` 따옴표 안에 4번 주소를 넣어요 (끝에 `/` 없이).
2. 사이트를 배포해요 (gh-pages). 이제 로그인 화면이 나와요.
3. 「가입 신청」 → 닉네임 · 서버 · 비밀번호 → 「운영자 코드가 있어요」를 펼쳐 `OWNER_SETUP_CODE` 를 넣고 신청 → 바로 주인(운영진)으로 들어와요.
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
- 주인 계정은 모든 칸이 「쓰기」예요. 운영진 지정과 주인 계정 변경은 주인만 할 수 있어요.
  권한 표 기본값에서 「가입 수락 · 권한 표」는 모두 숨김이라, 처음엔 주인만 관리 화면을 써요. 다른 운영진에게 맡기려면 사람별에서 그 칸을 「보기」나 「쓰기」로 바꿔요.

## 열쇠 바꾸기 (선택)

공격대 열쇠를 바꾸면 이미 올라간 암호문을 새 열쇠로 다시 올려야 해요. 필요할 때 따로 작업해요.
`SQUAD_KEY` 를 다시 `secret put` 하면 다음 접속부터 새 열쇠가 내려가요.

## 서버 API (참고)

| 주소 | 하는 일 |
|---|---|
| `POST /api/signup` | 가입 신청 `{nick, server, password, memo?, setup_code?}` |
| `POST /api/login` | 로그인 `{nick, server, password}` |
| `GET /api/me` | 나 · 권한 표 · 기록 범위 · (공격대를 볼 수 있으면) 열쇠 |
| `POST /api/password` | 비밀번호 바꾸기 `{old, password}` |
| `GET/PUT /api/prefs` | 장터 직업 레벨 `{levels:{목수:90,...}, asked}` |
| `GET /api/admin/pending` · `POST /api/admin/approve` · `POST /api/admin/reject` | 가입 대기 |
| `GET /api/admin/users` · `GET /api/admin/user?id=` | 사람 목록 · 한 사람 |
| `GET/PUT /api/admin/roles` | 역할 기본값 · 기록 범위 |
| `PUT /api/admin/overrides` · `POST /api/admin/role` | 사람별 권한 · 역할 |
| `POST /api/admin/suspend` · `POST /api/admin/reset-password` | 정지 · 비밀번호 초기화(임시 비밀번호 한 번) |

## 로컬 시험

```
cd worker
npm test        # node:sqlite 로 D1 흉내 → 가입 · 수락 · 로그인 · 권한 · 정지 · 시도 제한 (52개)
```
