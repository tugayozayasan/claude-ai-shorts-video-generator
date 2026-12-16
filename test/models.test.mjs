import assert from 'node:assert/strict';
import test from 'node:test';
import { routingTable, summarize } from '../lib/models.mjs';

test('routingTable defaults to the leader for planning and final decisions', () => {
  const leaders = routingTable({}).filter(row => row.isLeader);
  assert.deepEqual(leaders.map(row => row.key), ['plan', 'senaryo', 'son-kontrol']);
  for (const row of leaders) assert.equal(row.model, 'opus');
});

test('routingTable applies valid task overrides without redirecting leader tasks', () => {
  const defaults = routingTable({});
  const rows = routingTable({
    leaderModel: 'team-lead',
    routing: { plan: 'other', seo: 'writer-v2', ceviri: 'not a model' },
  });
  const model = key => rows.find(row => row.key === key).model;
  assert.equal(model('plan'), 'team-lead');
  assert.equal(model('seo'), 'writer-v2');
  assert.equal(model('ceviri'), defaults.find(row => row.key === 'ceviri').model);
  assert.deepEqual(routingTable({}), defaults);
});

test('summarize handles an empty accumulator and cache reads alone', () => {
  assert.deepEqual(summarize({}), []);
  const [row] = summarize({ cached: { input: 0, output: 0, cacheWrite: 0, cacheRead: 10 } });
  assert.equal(row.weight, 0);
  assert.equal(row.pct, 0);
});

test('summarize ranks input, output and cache writes, ignoring cache reads', () => {
  const rows = summarize({
    first: { input: 1, output: 1, cacheWrite: 0, cacheRead: 100 },
    second: { input: 1, output: 1, cacheWrite: 2, cacheRead: 0 },
  });
  assert.deepEqual(rows.map(row => [row.model, row.weight, row.pct]), [
    ['second', 4, 66.7],
    ['first', 2, 33.3],
  ]);
});
