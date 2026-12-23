import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const testCwd = mkdtempSync(join(tmpdir(), 'bylines-seed-safety-'));
const seedScript = resolve(projectRoot, 'src/backend/seed.js');
const articleSeedScript = resolve(projectRoot, 'src/backend/seed_engineering_articles.js');

after(() => rmSync(testCwd, { recursive: true, force: true }));

const runScript = (script, args, overrides = {}) => spawnSync(process.execPath, [script, ...args], {
  cwd: testCwd,
  encoding: 'utf8',
  env: {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    ...overrides,
  },
});

test('legacy seed refuses to clear data without explicit confirmation', () => {
  const result = runScript(seedScript, [], { NODE_ENV: 'development' });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /seed deletes existing data.*--confirm-reset/);
  assert.doesNotMatch(result.stdout, /Connecting to Supabase/);
});

test('legacy seed refuses to run against production', () => {
  const result = runScript(seedScript, ['--confirm-reset'], { NODE_ENV: 'production' });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /restricted to NODE_ENV=development/);
  assert.doesNotMatch(result.stdout, /Connecting to Supabase/);
});

test('legacy seed requires credentials from the private environment', () => {
  const result = runScript(seedScript, ['--confirm-reset'], { NODE_ENV: 'development' });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SEED_ADMIN_PASSWORD and SEED_AUTHOR_PASSWORD/);
  assert.doesNotMatch(result.stdout, /Connecting to Supabase/);
});

test('article publisher requires an exact count before it can write', () => {
  const result = runScript(articleSeedScript, ['--confirm-publish'], { NODE_ENV: 'development' });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /requires one --expected-count/);
  assert.doesNotMatch(result.stdout, /Published \d+\//);
});

test('full-batch article publishing still requires an exact count before database access', () => {
  const result = runScript(
    articleSeedScript,
    ['--confirm-publish', '--publish-all'],
    { NODE_ENV: 'development' }
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /requires one --expected-count/);
  assert.doesNotMatch(result.stderr, /Set SUPABASE_URL/);
  assert.doesNotMatch(result.stdout, /Published \d+\//);
});
