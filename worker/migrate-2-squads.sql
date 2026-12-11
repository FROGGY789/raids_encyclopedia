-- 역할 바꾸기 (방문자 · 공대원 · 운영진 → 수호자 + 공대별 공대원 · 공대장) — 한 번만
-- Cloudflare 대시보드 › D1 › jamkeon-auth › Console 에 붙여 넣고 실행 (줄마다 따로 실행해도 돼요)
-- 1) 공대 소속 칸 추가 (이미 있으면 "duplicate column" 오류가 나요 · 그럼 이 줄은 건너뛰어요)
ALTER TABLE users ADD COLUMN squads TEXT NOT NULL DEFAULT '{}';
-- 2) 예전 역할(visitor · member · staff)은 모두 수호자로 · 공대는 관리 › 사람별에서 정해요 (주인은 그대로 주인)
UPDATE users SET role = 'guard' WHERE role <> 'guard';
-- 3) 예전 역할 기본값 · 기록 범위 표는 새 역할과 맞지 않아 지움 (새 표는 roles2 · scopes2)
DELETE FROM settings WHERE k IN ('roles', 'scopes');
