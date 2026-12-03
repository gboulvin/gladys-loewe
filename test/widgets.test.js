import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { resetState } from '../src/devices/television.js';
import { TV_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ host: '192.168.1.50', mac: 'AA:BB:CC:DD:EE:FF' });
const widget = WIDGETS[TV_STATUS_WIDGET];

function fakeTv(t, on = true) {
  const bodies = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    bodies.push(init.body);
    if (!on) {
      throw new Error('down');
    }
    return { ok: true, status: 200 };
  });
  return bodies;
}

const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the tv_status content is valid whether the TV is on, in standby or unconfigured', async (t) => {
  fakeTv(t, true);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  globalThis.fetch.mock.mockImplementation(async () => {
    throw new Error('down');
  });
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  assert.deepEqual(validateWidgetContent(await getContent(normalizeConfig())), []);
});

test('the status row follows the TV', async (t) => {
  fakeTv(t, true);
  const statusOf = async () =>
    (await getContent()).components.find((c) => c.type === 'status').items[0];
  assert.equal((await statusOf()).color, 'success');
  globalThis.fetch.mock.mockImplementation(async () => {
    throw new Error('down');
  });
  assert.equal((await statusOf()).color, 'neutral');
});

test('every button action of the content is handled and answers a short toast', async (t) => {
  resetState();
  const bodies = fakeTv(t, true);
  const buttons = (await getContent()).components.filter((c) => c.type === 'button');
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params ?? {},
      settings: {},
      config,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
  assert.ok(bodies.some((b) => b.includes('InjectRCKey')));
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
