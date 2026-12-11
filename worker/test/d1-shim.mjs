// 테스트용: Cloudflare D1 흉내 (node:sqlite 메모리 DB 위에 prepare/bind/first/all/run 만)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function makeD1(schemaPath, fix) { // fix: 스키마 글자를 고쳐서 쓰기 (예전 표 흉내)
  const db = new DatabaseSync(':memory:');
  { const sql = readFileSync(schemaPath, 'utf8'); db.exec(fix ? fix(sql) : sql); }
  const stmt = (sql, args) => ({
    bind: (...a) => stmt(sql, a),
    async first() { const r = db.prepare(sql).get(...(args || [])); return r ? { ...r } : null; },
    async all() { return { results: db.prepare(sql).all(...(args || [])).map(r => ({ ...r })), success: true }; },
    async run() { const r = db.prepare(sql).run(...(args || [])); return { success: true, meta: { changes: r.changes } }; }
  });
  return { prepare: sql => stmt(sql, []), _db: db };
}
