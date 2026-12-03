# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- Loewe TV device, driven locally: power (Wake-on-LAN to switch on), volume, mute and channel keys, state read by polling.
- Scene trigger `tv_power_changed`, scene actions `tv_power` and `tv_send_key`, dashboard widget `tv_status`.
- "Test the connection" button, documentation and manifest texts in English, French, German and Spanish, new cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1, unchanged).

### Removed

- The demonstration devices, weather driver and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-loewe/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-loewe/releases/tag/v1.1.0
