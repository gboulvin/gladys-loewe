import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { resetState, television } from '../src/devices/television.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ host: '192.168.1.50', mac: 'AA:BB:CC:DD:EE:FF' });

test('every blueprint exposes the required shape', () => {
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(typeof bp.key, 'string', 'key must be a string');
    assert.equal(typeof bp.deviceExternalId, 'function', 'deviceExternalId must be a function');
    assert.equal(typeof bp.buildDevice, 'function', 'buildDevice must be a function');
  }
});

test('buildDiscoveredDevices returns one payload per blueprint', () => {
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, DEVICE_BLUEPRINTS.length);
  for (const device of devices) {
    assert.equal(typeof device.name, 'string');
    assert.ok(device.external_id, 'each device has an external_id');
    assert.ok(Array.isArray(device.features) && device.features.length > 0);
  }
});

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does: external_id
  // prefix, known category/type/unit, poll_frequency... A refusal is a 400
  // for the WHOLE list, so no device would show up in the Discovery tab.
  // Since SDK 0.16.1 it also refuses a feature missing a column Gladys needs
  // to create it (see the next test).
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, config));
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  // Gladys stores these columns NOT NULL, without a default. The discovery
  // publication does not check them on every core: a missing one then fails
  // only when the user clicks "Add", with an HTTP 422 such as
  // "t_device_feature.min cannot be null". The SDK fake refuses it on
  // publication (previous test); this one names the faulty feature, and also
  // checks that min does not exceed max, which the fake leaves alone.
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name ?? feature.external_id}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min must be a finite number`);
      assert.ok(Number.isFinite(feature.max), `${where}: max must be a finite number`);
      assert.ok(feature.min <= feature.max, `${where}: min must not exceed max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('Gladys polls exactly the devices that implement onPoll', () => {
  // A device carrying a `poll_frequency` is polled: a recent core sets
  // `should_poll: true` on it by itself, an older one needs it explicit, and
  // an explicit `should_poll: false` is never polled on either.
  const frequencies = Object.values(DEVICE_POLL_FREQUENCIES);
  for (const bp of DEVICE_BLUEPRINTS) {
    const device = bp.buildDevice(gladys, config);
    if (typeof bp.onPoll === 'function') {
      assert.ok(frequencies.includes(device.poll_frequency), `${bp.key}: invalid poll_frequency`);
      assert.equal(
        device.should_poll,
        true,
        `${bp.key}: the older cores poll only with should_poll`,
      );
    } else {
      assert.ok(
        device.poll_frequency === undefined || device.should_poll === false,
        `${bp.key}: polled for nothing`,
      );
    }
  }
});

// A fake TV: `answering` decides whether the SOAP service replies.
function fakeTv(t, answering = { value: true }) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, action: init.headers.SOAPAction, body: init.body });
    if (!answering.value) {
      throw new Error('connect ECONNREFUSED');
    }
    return { ok: true, status: 200 };
  });
  return calls;
}

const powerFeature = (g) => ({ external_id: g.externalIds('television', 'tv-1').feature('power') });

test('the poller reads the TV at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  fakeTv(t);
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const tv = { external_id: television.deviceExternalId(fresh) };
  const everyFiveMinutes = normalizeConfig({ host: 'tv.local', poll_frequency: 300 });

  assert.equal(await pollDevice(fresh, tv, everyFiveMinutes), true, 'the first poll reads');
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await pollDevice(fresh, tv, everyFiveMinutes), false, 'skipped at 1 min');
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES * 4);
  assert.equal(await pollDevice(fresh, tv, everyFiveMinutes), true, 'read again at 5 min');
});

test('the poller retries a failed read at the next poll', async (t) => {
  const pollDevice = createPoller();
  const fresh = createFakeGladys();
  t.mock.method(fresh, 'publishState', async () => {
    throw new Error('Gladys down');
  });
  fakeTv(t);
  const tv = { external_id: television.deviceExternalId(fresh) };
  await assert.rejects(pollDevice(fresh, tv, config), /Gladys down/);
  fresh.publishState.mock.restore();
  assert.equal(await pollDevice(fresh, tv, config), true);
});

test('the poller ignores an unknown device', async () => {
  assert.equal(await createPoller()(gladys, { external_id: 'nope' }, config), false);
});

test('device external_ids are unique and routed back to their blueprint', () => {
  const ids = buildDiscoveredDevices(gladys, config).map((d) => d.external_id);
  assert.equal(new Set(ids).size, ids.length);
  for (const bp of DEVICE_BLUEPRINTS) {
    assert.equal(findBlueprintByDevice(gladys, { external_id: bp.deviceExternalId(gladys) }), bp);
  }
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'unknown' }), undefined);
});

test('a poll publishes the power state and fires one event per transition', async (t) => {
  resetState();
  const answering = { value: true };
  fakeTv(t, answering);
  const fresh = createFakeGladys();

  await television.onPoll(fresh, config);
  assert.equal(fresh.fake.states.at(-1).state, 1);
  assert.equal(fresh.fake.sceneEvents.length, 0, 'the first read is no transition');

  await television.onPoll(fresh, config);
  assert.equal(fresh.fake.sceneEvents.length, 0, 'an unchanged state fires nothing');

  answering.value = false;
  await television.onPoll(fresh, config);
  assert.equal(fresh.fake.states.at(-1).state, 0);
  assert.equal(fresh.fake.sceneEvents.length, 1);
  assert.deepEqual(fresh.fake.sceneEvents[0], {
    key: 'tv_power_changed',
    data: { device: television.deviceExternalId(fresh), state: 'off' },
  });
});

test('a poll without a configured address does nothing', async (t) => {
  const calls = fakeTv(t);
  await television.onPoll(gladys, normalizeConfig());
  assert.equal(calls.length, 0);
});

test('switching off presses standby only when the TV is on', async (t) => {
  resetState();
  const calls = fakeTv(t);
  const fresh = createFakeGladys();
  await television.onSetValue(fresh, { feature: powerFeature(fresh), value: 0, config });
  const key = calls.find((c) => c.action.includes('InjectRCKey'));
  assert.ok(key.body.includes('<InputEventSequence>12<'), 'standby key');
  assert.equal(fresh.fake.states.at(-1).state, 0);
});

test('switching on wakes a TV in standby with Wake-on-LAN', async (t) => {
  resetState();
  fakeTv(t, { value: false });
  const fresh = createFakeGladys();
  t.mock.method(fresh, 'wakeOnLan', async () => {});
  await television.onSetValue(fresh, { feature: powerFeature(fresh), value: 1, config });
  assert.deepEqual(fresh.wakeOnLan.mock.calls[0].arguments, ['AA:BB:CC:DD:EE:FF']);
});

test('switching on a TV in standby needs the MAC address', async (t) => {
  fakeTv(t, { value: false });
  await assert.rejects(
    television.onSetValue(gladys, {
      feature: powerFeature(gladys),
      value: 1,
      config: normalizeConfig({ host: 'tv.local' }),
    }),
    /MAC/,
  );
});

test('volume and channel features press their remote key', async (t) => {
  const calls = fakeTv(t);
  const ids = gladys.externalIds('television', 'tv-1');
  await television.onSetValue(gladys, {
    feature: { external_id: ids.feature('volume-up') },
    value: 1,
    config,
  });
  assert.ok(calls[0].body.includes('<InputEventSequence>16<'));
  await assert.rejects(
    television.onSetValue(gladys, { feature: { external_id: 'x' }, value: 1, config }),
    /Unknown feature/,
  );
});

test('a refused key fails the command', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 500 }));
  const ids = gladys.externalIds('television', 'tv-1');
  await assert.rejects(
    television.onSetValue(gladys, {
      feature: { external_id: ids.feature('volume-mute') },
      value: 1,
      config,
    }),
    /refused/,
  );
});

test('commands fail clearly when no address is configured', async () => {
  await assert.rejects(
    television.onSetValue(gladys, {
      feature: powerFeature(gladys),
      value: 1,
      config: normalizeConfig(),
    }),
    /address/,
  );
});

test('the test_connection action answers in four languages', async (t) => {
  const run = (cfg) => television.actions.test_connection(gladys, { config: cfg });
  fakeTv(t);
  for (const message of [await run(config), await run(normalizeConfig())]) {
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(message[lang], `missing ${lang}`);
    }
  }
  globalThis.fetch.mock.mockImplementation(async () => {
    throw new Error('down');
  });
  assert.match((await run(config)).en, /does not answer/);
});
