import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const source = fs.readFileSync(new URL('../../public/api/bootstrap.php', import.meta.url), 'utf8');

test('website startup uses the explicitly configured schema runner', () => {
  assert.match(source, /require_once __DIR__ \. '\/schema-updates\.php'/);
  assert.match(source, /attaie_ensure_connection_schema\(db\(\), 'website'\)/);
  assert.match(source, /ATTAIE_SCHEMA_ENABLED/);
});

test('website startup never replays legacy DDL or trusts filesystem success markers', () => {
  assert.doesNotMatch(source, /CREATE TABLE|ALTER TABLE|\.migrated|file_put_contents/);
  assert.doesNotMatch(source, /@\$conn->query/);
});
