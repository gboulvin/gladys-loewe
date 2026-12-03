// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the
// received object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest (`host` and `mac` have none: the user fills
// them in).
export const DEFAULT_CONFIG = {
  host: '',
  mac: '',
  // Seconds between two reads of the TV state. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 60,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // A host typed in a form may carry spaces or a scheme: keep the bare name.
    host: String(raw.host ?? '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/[/:].*$/, ''),
    mac: String(raw.mac ?? '').trim(),
    // Config may arrive as strings from a form.
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
