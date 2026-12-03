// -----------------------------------------------------------------------------
// Device type: TELEVISION (one Loewe TV, reached over the local network).
//
// Features: power (on/off), volume up/down/mute and channel up/down keys.
// The power state is read by polling; every change of it fires the
// `tv_power_changed` scene trigger.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { createLoewe } from '../loewe.js';
import { NOT_CONFIGURED, msg } from '../i18n.js';

const DEVICE_TYPE = 'television';
const logger = createLogger({ name: DEVICE_TYPE });

// Platform id: the integration drives ONE TV, whose address (the only thing
// the TV gives us) can change with the DHCP lease: the id must not follow it.
const PLATFORM_DEVICE_ID = 'tv-1';

// Scene trigger key, as declared in the manifest. Keys are forever.
export const TV_POWER_CHANGED_TRIGGER = 'tv_power_changed';

const FEATURE = {
  POWER: 'power',
  VOLUME_UP: 'volume-up',
  VOLUME_DOWN: 'volume-down',
  VOLUME_MUTE: 'volume-mute',
  CHANNEL_UP: 'channel-up',
  CHANNEL_DOWN: 'channel-down',
};

// Key pressed by each remote-control feature (names of RC_KEYS in loewe.js).
const KEY_OF_FEATURE = {
  [FEATURE.VOLUME_UP]: 'volume_up',
  [FEATURE.VOLUME_DOWN]: 'volume_down',
  [FEATURE.VOLUME_MUTE]: 'mute',
  [FEATURE.CHANNEL_UP]: 'channel_up',
  [FEATURE.CHANNEL_DOWN]: 'channel_down',
};

// Last known power state (null = not read yet).
let lastPower = null;

export function resetState() {
  lastPower = null;
}

const buttonFeature = (ids, name, key, type) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.TELEVISION,
  type,
  min: 0,
  max: 1,
  read_only: false,
  has_feedback: false,
  keep_history: false,
});

async function publishPower(gladys, on, config) {
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const changed = lastPower !== null && lastPower !== on;
  lastPower = on;
  await gladys.publishState(ids.feature(FEATURE.POWER), on ? 1 : 0);
  if (changed) {
    // One event per TRANSITION, never one per poll. `data` is flat and only
    // carries keys the trigger declares (`device` filter, `state` variable).
    await gladys.publishSceneEvent(TV_POWER_CHANGED_TRIGGER, {
      device: ids.device,
      state: on ? 'on' : 'off',
    });
  }
  logger.debug(`power -> ${on ? 'on' : 'off'} (host ${config.host})`);
}

/**
 * Switch the TV on or off. The standby key toggles: it is only sent when the
 * TV is not already in the requested state. A TV in standby no longer answers
 * on the network, so it is woken up with Wake-on-LAN (MAC address required).
 */
export async function setPower(gladys, config, on) {
  if (!config.host) {
    throw new Error(NOT_CONFIGURED.en);
  }
  const loewe = createLoewe(config);
  const isOn = await loewe.isOn();
  if (isOn !== on) {
    if (on) {
      if (!config.mac) {
        throw new Error('The TV is in standby: enter its MAC address to wake it up.');
      }
      await gladys.wakeOnLan(config.mac);
    } else {
      await loewe.sendKey('standby');
    }
  }
  await publishPower(gladys, on, config);
}

/** Press a remote key (name of RC_KEYS) on the TV. */
export async function pressKey(config, key) {
  if (!config.host) {
    throw new Error(NOT_CONFIGURED.en);
  }
  await createLoewe(config).sendKey(key);
}

export const television = {
  key: DEVICE_TYPE,
  sceneTriggers: [TV_POWER_CHANGED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const { TELEVISION } = DEVICE_FEATURE_TYPES;
    return {
      name: 'Loewe TV',
      external_id: ids.device,
      // Gladys polls once a minute; the user's interval is applied by skipping.
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      should_poll: true,
      features: [
        {
          name: 'Power',
          external_id: ids.feature(FEATURE.POWER),
          category: DEVICE_FEATURE_CATEGORIES.TELEVISION,
          type: TELEVISION.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
        buttonFeature(ids, 'Volume up', FEATURE.VOLUME_UP, TELEVISION.VOLUME_UP),
        buttonFeature(ids, 'Volume down', FEATURE.VOLUME_DOWN, TELEVISION.VOLUME_DOWN),
        buttonFeature(ids, 'Mute', FEATURE.VOLUME_MUTE, TELEVISION.VOLUME_MUTE),
        buttonFeature(ids, 'Channel up', FEATURE.CHANNEL_UP, TELEVISION.CHANNEL_UP),
        buttonFeature(ids, 'Channel down', FEATURE.CHANNEL_DOWN, TELEVISION.CHANNEL_DOWN),
      ],
    };
  },

  async onPoll(gladys, config) {
    if (!config.host) {
      return;
    }
    await publishPower(gladys, await createLoewe(config).isOn(), config);
  },

  async onSetValue(gladys, { feature, value, config }) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    if (feature.external_id === ids.feature(FEATURE.POWER)) {
      await setPower(gladys, config, value === 1);
      return;
    }
    const entry = Object.entries(KEY_OF_FEATURE).find(
      ([name]) => ids.feature(name) === feature.external_id,
    );
    if (!entry) {
      throw new Error(`Unknown feature ${feature.external_id}`);
    }
    await pressKey(config, entry[1]);
  },

  // Manifest action: the "Test the connection" button of the Configuration.
  actions: {
    async test_connection(gladys, { config }) {
      if (!config.host) {
        return NOT_CONFIGURED;
      }
      if (await createLoewe(config).isOn()) {
        return msg(
          'The TV answers: the connection works.',
          'Le téléviseur répond : la connexion fonctionne.',
          'Der Fernseher antwortet: Die Verbindung funktioniert.',
          'El televisor responde: la conexión funciona.',
        );
      }
      return msg(
        'The TV does not answer. Switch it on and check its address.',
        'Le téléviseur ne répond pas. Allumez-le et vérifiez son adresse.',
        'Der Fernseher antwortet nicht. Schalten Sie ihn ein und prüfen Sie die Adresse.',
        'El televisor no responde. Enciéndalo y compruebe su dirección.',
      );
    },
  },
};
