import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

test('targets uses per-style reference measurements or the default thresholds', async t => {
  // refs.mjs resolves refs/ relative to itself. Never touch a developer's own references.
  const root = mkdtempSync(join(tmpdir(), 'shorts-targets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'lib'));
  for (const file of ['refs.mjs', 'platform.mjs']) {
    copyFileSync(new URL('../lib/' + file, import.meta.url), join(root, 'lib', file));
  }
  const { targets } = await import(pathToFileURL(join(root, 'lib', 'refs.mjs')).href);
  const defaults = { luma: 90, sat: 20, darkPct: 5, fromRefs: 0 };
  assert.deepEqual(targets('demo'), defaults);

  const dir = join(root, 'refs', 'demo');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'first.json'), JSON.stringify({ luma: 101, sat: 41, darkPct: 0 }));
  assert.deepEqual(targets('demo'), { luma: 91, sat: 35, darkPct: 3, fromRefs: 1 });

  writeFileSync(join(dir, 'second.json'), JSON.stringify({ luma: 130, sat: 31, darkPct: 6 }));
  assert.deepEqual(targets('demo'), { luma: 91, sat: 26, darkPct: 8, fromRefs: 2 });
  assert.deepEqual(targets('other'), defaults);
});
