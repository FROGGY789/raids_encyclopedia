-- 잼킨 계정 · 권한 (Cloudflare D1)
-- 적용: npx wrangler d1 execute jamkeon-auth --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nick        TEXT    NOT NULL,              -- 게임 캐릭터 이름
  server      TEXT    NOT NULL,              -- 모그리 · 초코보 · 카벙클 · 톤베리 · 펜리르
  nick_key    TEXT    NOT NULL UNIQUE,       -- 소문자 닉네임@서버 (중복 확인용)
  pw_hash     TEXT    NOT NULL,              -- PBKDF2-SHA256 결과 (base64)
  pw_salt     TEXT    NOT NULL,              -- 사람마다 다른 salt (base64)
  pw_iter     INTEGER NOT NULL,              -- 반복 횟수 (사람마다 저장 → 나중에 올려도 옛 비밀번호가 맞음)
  role        TEXT    NOT NULL DEFAULT 'guard',    -- guard 수호자 (공대 역할은 squads 에)
  status      TEXT    NOT NULL DEFAULT 'pending',  -- pending 대기 · active · suspended 정지
  is_owner    INTEGER NOT NULL DEFAULT 0,    -- 주인 (모든 칸 쓰기)
  memo        TEXT    NOT NULL DEFAULT '',   -- 가입 신청 때 남긴 한마디
  created_at  INTEGER NOT NULL,              -- 유닉스 초
  last_login  INTEGER,
  approved_by INTEGER,
  prefs       TEXT    NOT NULL DEFAULT '{}', -- {"levels":{"목수":90,...},"asked":true}
  overrides   TEXT    NOT NULL DEFAULT '{}', -- 사람별 권한 {"review.board":"w",...}
  squads      TEXT    NOT NULL DEFAULT '{}', -- 공대 소속 {"공대id":"member" 공대원 | "lead" 공대장}
  raid_name   TEXT    NOT NULL DEFAULT '',   -- 공대 안 이름 (전투 기록 속 캐릭터 이름 · 비면 닉네임으로 판정)
  token_ver   INTEGER NOT NULL DEFAULT 0,    -- 올리면 그 사람의 옛 로그인 표가 전부 무효
  must_change INTEGER NOT NULL DEFAULT 0     -- 비밀번호 초기화 뒤 1
);
CREATE INDEX IF NOT EXISTS users_status ON users(status);

-- 역할 기본값(roles2) · 기록 범위(scopes2) · 공대 목록(squad_groups) — JSON 한 덩어리씩. 없으면 코드의 기본값을 씀
CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

-- 로그인 · 가입 시도 횟수 (IP · 닉네임별, 잠깐 쓰고 버림)
CREATE TABLE IF NOT EXISTS attempts (
  k        TEXT PRIMARY KEY,
  n        INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
