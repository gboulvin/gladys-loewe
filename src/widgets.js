// -----------------------------------------------------------------------------
// Dashboard widgets, declared in the manifest `widgets` and registered by
// index.js. The content is declarative (rendered by the Gladys core).
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { pressKey, setPower } from './devices/television.js';
import { createLoewe } from './loewe.js';
import { msg } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const TV_STATUS_WIDGET = 'tv_status';

// Keys of the `button` actions of the tv_status content.
const ACTIONS = {
  POWER_TOGGLE: 'power_toggle',
  VOLUME_UP: 'volume_up',
  VOLUME_DOWN: 'volume_down',
  MUTE: 'mute',
};

const DONE = msg('Done.', 'Fait.', 'Erledigt.', 'Hecho.');

const button = (label, icon, key, style = 'secondary') => ({
  type: 'button',
  label,
  icon,
  style,
  action: { key, params: {} },
});

export const WIDGETS = {
  [TV_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${TV_STATUS_WIDGET}`);
      const configured = Boolean(config.host);
      const on = configured ? await createLoewe(config).isOn() : false;
      const state = !configured
        ? {
            value: msg('Not configured', 'Non configuré', 'Nicht konfiguriert', 'Sin configurar'),
            color: WIDGET_COLORS.WARNING,
          }
        : on
          ? { value: msg('On', 'Allumé', 'Ein', 'Encendido'), color: WIDGET_COLORS.SUCCESS }
          : {
              value: msg('Standby', 'En veille', 'Standby', 'En espera'),
              color: WIDGET_COLORS.NEUTRAL,
            };
      return {
        ttl_seconds: 60,
        components: [
          {
            type: 'status',
            items: [
              {
                label: msg('Loewe TV', 'Téléviseur Loewe', 'Loewe-Fernseher', 'Televisor Loewe'),
                icon: 'tv',
                ...state,
              },
            ],
          },
          button(
            msg('Power', 'Marche/veille', 'Ein/Aus', 'Encender/apagar'),
            'power',
            ACTIONS.POWER_TOGGLE,
            'primary',
          ),
          button(msg('Volume +', 'Volume +', 'Lauter', 'Volumen +'), 'volume-2', ACTIONS.VOLUME_UP),
          button(
            msg('Volume -', 'Volume -', 'Leiser', 'Volumen -'),
            'volume-1',
            ACTIONS.VOLUME_DOWN,
          ),
          button(msg('Mute', 'Muet', 'Stumm', 'Silencio'), 'volume-x', ACTIONS.MUTE),
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${TV_STATUS_WIDGET}.${actionKey}`);
      switch (actionKey) {
        case ACTIONS.POWER_TOGGLE:
          await setPower(gladys, config, !(await createLoewe(config).isOn()));
          break;
        case ACTIONS.VOLUME_UP:
          await pressKey(config, 'volume_up');
          break;
        case ACTIONS.VOLUME_DOWN:
          await pressKey(config, 'volume_down');
          break;
        case ACTIONS.MUTE:
          await pressKey(config, 'mute');
          break;
        default:
          // Throwing acks the action as failed: the message reaches the user.
          throw new Error(`Unknown widget action: ${actionKey}`);
      }
      return DONE;
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
