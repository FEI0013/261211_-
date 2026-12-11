import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

test('official X6 snapshot retains every declared example and verified source file', () => {
  const vendor = 'src/vendor/antv-x6-v3.1.7', site = join(vendor, 'site/examples');
  const snapshot = JSON.parse(readFileSync(join(vendor, 'SOURCE.json'), 'utf8')) as { commit: string; files: { path: string; sha256: string }[] };
  const catalog = JSON.parse(readFileSync('src/x6-official/catalog.json', 'utf8')) as { id: string }[];
  assert.equal(snapshot.commit, '172e9df9c42591c685434b5fa78dbfb37db901ac');
  for (const file of snapshot.files) assert.equal(createHash('sha256').update(readFileSync(file.path)).digest('hex'), file.sha256, file.path);
  function metaFiles(dir: string): string[] { return readdirSync(dir, { withFileTypes: true }).flatMap(item => item.isDirectory() ? metaFiles(join(dir, item.name)) : item.name === 'meta.json' ? [join(dir, item.name)] : []); }
  const declared = metaFiles(site).flatMap(file => (JSON.parse(readFileSync(file, 'utf8')).demos as { filename: string }[]).map(demo => relative(site, join(file, '..', demo.filename)).replaceAll('\\', '/'))).sort();
  assert.deepEqual(catalog.map(item => item.id).sort(), declared);
  assert.equal(new Set(declared).size, declared.length);
});
