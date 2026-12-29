import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeConfiguredWsUrl,
  resolveStandaloneMode,
  resolveWsUrl,
} from './runtimeFeatures';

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

test('normalizes bare IP:port, http, https, and ws multiplayer URLs cleanly', () => {
  assert.equal(normalizeConfiguredWsUrl('8.136.38.246:3000'), 'ws://8.136.38.246:3000/ws');
  assert.equal(normalizeConfiguredWsUrl('http://8.136.38.246:3000/'), 'ws://8.136.38.246:3000/ws');
  assert.equal(normalizeConfiguredWsUrl('ws://8.136.38.246:3000/ws'), 'ws://8.136.38.246:3000/ws');
  assert.equal(normalizeConfiguredWsUrl('https://game.example.com'), 'wss://game.example.com/ws');
  assert.equal(normalizeConfiguredWsUrl(''), '');
  assert.equal(normalizeConfiguredWsUrl(undefined), '');
});

test('falls back to same-origin /ws when no custom server URL is configured', () => {
  assert.equal(resolveWsUrl('', 'https:', 'example.com'), 'wss://example.com/ws');
  assert.equal(resolveWsUrl(undefined, 'http:', 'localhost:3000'), 'ws://localhost:3000/ws');
  assert.equal(
    resolveWsUrl('8.136.38.246:3000', 'https:', 'localhost'),
    'ws://8.136.38.246:3000/ws'
  );
});
