import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStandaloneMode } from './runtimeFeatures';

test('treats explicit truthy strings and booleans as standalone mode', () => {
  assert.equal(resolveStandaloneMode('true'), true);
  assert.equal(resolveStandaloneMode('TRUE'), true);
  assert.equal(resolveStandaloneMode(' 1 '), true);
  assert.equal(resolveStandaloneMode('yes'), true);
  assert.equal(resolveStandaloneMode(true), true);
});

test('defaults to online mode for unset, false, or unrelated values', () => {
  assert.equal(resolveStandaloneMode(undefined), false);
  assert.equal(resolveStandaloneMode(''), false);
  assert.equal(resolveStandaloneMode('false'), false);
  assert.equal(resolveStandaloneMode('0'), false);
  assert.equal(resolveStandaloneMode(false), false);
  assert.equal(resolveStandaloneMode('online'), false);
});
