# 실시간 서버 (jamkeon-live)

스프레드시트처럼 바로바로 보여야 하는 세 곳만 맡음. 나머지(로그인 · 권한 · 저장)는 원래 워커(`worker/`)가 그대로 함.

| 방 | 누가 | 하는 일 |
|---|---|---|
| `/make` | 같은 부대 (권한 「잠수함 제작 표 같이 쓰기」) | 잠수함 제작 표. 칸 하나 고칠 때마다 저장하고 모두에게 보냄 |
| `/lobby` | 모두 | 지금 접속 중인 사람. 명단은 주인에게만 보냄 |
| `/album` | 앨범을 볼 수 있는 사람 | 커서 · 새 글 신호 (저장은 원래 워커) |

## 올리기 (처음 한 번 · 명령어 없이)
1. **원래 워커부터**: `worker/src/index.js` 최신 파일을 `jamkeon-auth` 에 올림 (`/api/live` 가 있어야 로그인 확인이 됨).
2. Cloudflare → Workers & Pages → Create → GitHub 저장소 연결 → 이 저장소 고르기.
3. 이름 `jamkeon-live` · 브랜치 `claude/tender-tesla-h38xln` · Root directory `live` · Deploy command `npx wrangler deploy` → 배포.
4. 그다음부터는 `live/` 가 바뀔 때마다 알아서 다시 올라감 (Build watch paths 에 `live/*`).

Durable Objects(SQLite)는 무료 플랜으로 됨. 비밀값은 필요 없음.

## 시험
- `node live/test/core.test.mjs` : 화면과 서버의 규칙이 같은지
- `node live/test/live.test.mjs http://127.0.0.1:8799` : `wrangler dev` 로 띄운 서버에 여러 명이 동시에 붙어 봄 (시험용 계정 서버는 파일 머리말 참고)
