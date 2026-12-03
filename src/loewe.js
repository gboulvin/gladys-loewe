// -----------------------------------------------------------------------------
// Local driver for Loewe TVs.
//
// Loewe sets expose the SOAP service their "Loewe Remote" app uses, on TCP
// port 905 of the TV, in the local network (no cloud, no account). The only
// call used here is `InjectRCKey`, which presses a remote-control key; the
// key codes are the standard RC5 codes of the Loewe remote. A standby TV closes
// that service: "the service answers" is how the power state is read.
//
// `fetch` is injected so the tests never touch the network.
// -----------------------------------------------------------------------------

export const LOEWE_PORT = 905;
export const REQUEST_TIMEOUT_MS = 3000;

// Remote-control keys (RC5 codes). Keys are forever: scenes store them.
export const RC_KEYS = {
  standby: 12,
  mute: 13,
  volume_up: 16,
  volume_down: 17,
  channel_up: 32,
  channel_down: 33,
};

const SERVICE = 'urn:loewe.de:service:Tablet:1';

function envelope(action, args = '') {
  return (
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" ' +
    's:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">' +
    `<s:Body><u:${action} xmlns:u="${SERVICE}">${args}</u:${action}></s:Body></s:Envelope>`
  );
}

export function createLoewe(config, fetchImpl = globalThis.fetch) {
  const url = `http://${config.host}:${LOEWE_PORT}/loewe_tablet_2/`;

  async function call(action, args) {
    return fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${SERVICE}#${action}"` },
      body: envelope(action, args),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  }

  return {
    /** True when the TV answers (switched on); false when it is in standby or off. */
    async isOn() {
      if (!config.host) {
        return false;
      }
      try {
        await call('GetCurrentStatus');
        return true;
      } catch {
        return false;
      }
    },

    /** Press a remote-control key (a name of RC_KEYS). Throws when the TV refuses. */
    async sendKey(key) {
      const code = RC_KEYS[key];
      if (code === undefined) {
        throw new Error(`Unknown key: ${key}`);
      }
      const response = await call(
        'InjectRCKey',
        `<InputEventSequence>${code}</InputEventSequence>`,
      );
      if (!response.ok) {
        throw new Error(`The TV refused the key ${key} (HTTP ${response.status})`);
      }
    },
  };
}
