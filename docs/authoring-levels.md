# Choosing an authoring level

## Level 1: `declarative`

Use for settings, settings sections, palette/thread/session commands with declarative actions, composer mentions, skills, Team Agent metadata and MCP declarations. No plugin process runs.

- Declare `contributes.settings` and optionally `contributes.settingsSections`.
- If only `contributes.settings` is present, Braid creates an implicit Settings → Plugins section titled with the plugin name.
- Commands without an `action` cannot run on a non-sidecar profile.

## Level 2: `sandboxed-ui`

Use when you need a static native panel beside declarative settings.

- Declare `contributes.panels` with `ui: "components"` and an `entry` such as `ui/panel.json`.
- Entry files may be a node array, `{ "title", "nodes" }`, or one node object. Braid validates and sanitizes the tree before rendering.
- Use `contributes.settingsSections` with `mode: "panel"` or `"hybrid"` to combine the panel with settings.
- There is no plugin JavaScript, HTML or `host.*` bridge. Panel actions are host-acknowledged and return the static tree.

## Level 3: `sidecar`

Use when you need dynamic data, runtime state, sidecar-rendered UI, command handlers or privileged host bridge access.

- Set `execution: "sidecar"` and `main` to an executable or `.mjs`/`.js`/`.sh` file inside the package.
- Implement JSON-RPC 2.0 over NDJSON stdin/stdout:
  - Host → sidecar: `activate`, `panel.render`, `panel.action`, `command.invoke`, `deactivate`.
  - Sidecar → host callbacks: `host.*` methods allowed by announced capabilities.
  - Host notifications: `settings.updated` (accept or ignore).
- Return `capabilities_ack` from `activate` as a subset of the manifest capabilities.
- Keep returned UI trees within the documented limits (depth ≤ 32, ≤ 500 nodes, bounded strings/tables/options, valid action IDs and same-plugin navigation targets).

## Level comparison

| Need | Profile |
| --- | --- |
| Settings, presets, declarations, skills | `declarative` |
| Static native panel or notes board | `sandboxed-ui` |
| Runtime data, dynamic UI, commands, host services | `sidecar` |
| Static data pack only | `data` |

When unsure, start at the lowest level and move up only when a required contribution is rejected by validation.
