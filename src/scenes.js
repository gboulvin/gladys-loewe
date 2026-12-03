// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; the
// handler returns the declared scalar outputs. A throw fails THIS action only.
// The scene TRIGGER (`tv_power_changed`) is fired by the television device.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { pressKey, setPower } from './devices/television.js';
import { RC_KEYS } from './loewe.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async tv_power(gladys, { fields, config }) {
    logger.info(`Scene action tv_power <- ${fields.state}`);
    await setPower(gladys, config, fields.state === 'on');
    return { state: fields.state };
  },

  async tv_send_key(gladys, { fields, config }) {
    logger.info(`Scene action tv_send_key <- ${fields.key}`);
    if (!(fields.key in RC_KEYS)) {
      throw new Error(`Unknown key: ${fields.key}`);
    }
    await pressKey(config, fields.key);
    return { sent: true };
  },
};
