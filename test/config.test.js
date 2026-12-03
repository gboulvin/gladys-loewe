import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps only the bare host name', () => {
  assert.equal(normalizeConfig({ host: ' http://192.168.1.50:905/ ' }).host, '192.168.1.50');
  assert.equal(normalizeConfig({ host: 'tv.local' }).host, 'tv.local');
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ poll_frequency: '600' });
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default poll frequency', () => {
  assert.equal(normalizeConfig({ host: 'tv' }).poll_frequency, DEFAULT_CONFIG.poll_frequency);
});
