import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../../'+p,import.meta.url),'utf8');
test('manual cPanel locator supports private staff service/config without environment setup',()=>{
 assert.match(read('public/staff-api/index.php'),/paths\.php/);
 assert.match(read('public/staff-api/index.php'),/config_file/);
 assert.match(read('public/staff-api/paths.example.php'),/app_directory/);
 assert.match(read('public/staff-api/.htaccess'),/paths/);
});
test('website manual mode remains default until explicit V2 schema opt-in',()=>{
 const php=read('public/api/bootstrap.php').replace(/\r/g,'');
 assert.ok(php.includes("!defined('ATTAIE_SCHEMA_ENABLED') || ATTAIE_SCHEMA_ENABLED !== true"));
 assert.doesNotMatch(php,/CREATE TABLE|ALTER TABLE|\.migrated/);
 assert.match(read('public/api/db.example.php'),/define\('ATTAIE_SCHEMA_ENABLED', false\)/);
});
