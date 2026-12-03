# Loewe

Control your Loewe TV from Gladys, over your local network (no cloud, no account).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Loewe** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab of the integration:

- **TV address**: the IP address (or host name) of the TV. Give the TV a fixed address in your router.
- **TV MAC address** (optional): needed to switch the TV on from standby (Wake-on-LAN).
- **Refresh interval**: how often the TV state is read (one minute minimum).

Then use **Test the connection** (the TV must be switched on). Go to the Discovery tab and add the **Loewe TV** device.

## Usage

The TV device offers power, volume up/down, mute and channel up/down. The power state is read by polling: a TV in standby does not answer on the network, so it is shown as off. The protocol is the one of the Loewe remote app; it is not verified on every Loewe model.

## Scenes and dashboards

- **Trigger** _TV switched on or off_: fires when the TV changes between on and standby (filter on the new state; the variable `state` is `on` or `off`).
- **Action** _Switch the TV on or off_, and _Press a remote key_ (volume, mute, channel).
- **Widget** _Loewe TV_: state of the TV with power, volume and mute buttons.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-loewe/issues).
