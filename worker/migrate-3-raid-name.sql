-- 「공대 안 이름」 칸 추가 (계정 ↔ 전투 기록 속 캐릭터 이름 잇기) — 한 번만
-- Cloudflare 대시보드 › D1 › jamkeon-auth › Console 에 붙여 넣고 실행
-- 이미 있으면 "duplicate column" 오류가 나요 · 그럼 건너뛰어요
ALTER TABLE users ADD COLUMN raid_name TEXT NOT NULL DEFAULT '';
