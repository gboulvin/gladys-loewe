import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { television, resetState } from '../src/devices/television.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: '192.168.1.50' });
const declarationOf = (key) => manifest.scene_actions.find((a) => a.key === key);
const keysOf = (list) => (list ?? []).map((e) => e.key);

function fakeFetch(t, ok = true) {
  const bodies = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    bodies.push(init.body);
    if (!ok) {
      throw new Error('down');
    }
    return { ok: true, status: 200 };
  });
  return bodies;
}

test('tv_power switches the TV off and returns the declared outputs', async (t) => {
  resetState();
  const bodies = fakeFetch(t);
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.tv_power(gladys, { fields: { state: 'off' }, config });
  assert.deepEqual(outputs, { state: 'off' });
  assert.ok(bodies.some((b) => b.includes('InjectRCKey')));
  for (const key of Object.keys(outputs)) {
    assert.ok(keysOf(declarationOf('tv_power').outputs).includes(key));
  }
});

test('tv_power fails when the address is missing', async () => {
  await assert.rejects(
    SCENE_ACTIONS.tv_power(createFakeGladys(), {
      fields: { state: 'on' },
      config: normalizeConfig(),
    }),
    /address/,
  );
});

test('tv_send_key presses every key its field offers', async (t) => {
  const bodies = fakeFetch(t);
  const options = declarationOf('tv_send_key').fields[0].options;
  for (const { value } of options) {
    assert.deepEqual(
      await SCENE_ACTIONS.tv_send_key(createFakeGladys(), { fields: { key: value }, config }),
      { sent: true },
    );
  }
  assert.equal(bodies.length, options.length);
});

test('tv_send_key rejects an unknown key', async () => {
  await assert.rejects(
    SCENE_ACTIONS.tv_send_key(createFakeGladys(), { fields: { key: 'bogus' }, config }),
    /Unknown key/,
  );
});

test('tv_power_changed data only carries declared keys, with a valid state', async (t) => {
  resetState();
  const answering = { on: true };
  t.mock.method(globalThis, 'fetch', async () => {
    if (!answering.on) {
      throw new Error('down');
    }
    return { ok: true, status: 200 };
  });
  const gladys = createFakeGladys();
  await television.onPoll(gladys, config);
  answering.on = false;
  await television.onPoll(gladys, config);
  const [{ data }] = gladys.fake.sceneEvents;
  const trigger = manifest.scene_triggers.find((x) => x.key === 'tv_power_changed');
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const key of Object.keys(data)) {
    assert.ok(declared.includes(key), `data.${key} is not declared`);
  }
  const states = trigger.fields.find((f) => f.key === 'state').options.map((o) => o.value);
  assert.ok(states.includes(data.state));
  assert.equal(data.device, television.deviceExternalId(gladys));
});
