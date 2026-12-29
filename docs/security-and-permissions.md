# Security, permissions and sidecar notes

## Capabilities and consent

Braid has a closed capability enum:

`thread:read`, `thread:wakeup`, `agent:spawn`, `agent:orchestrate`, `worktree:manage`, `approval:request`, `workspace:read`, `storage:own`, `settings:own`, `mcp:register`, `notifications:show`, `providers:read`.

- Declare only capabilities the plugin actually uses.
- Privileged capabilities (`agent:spawn`, `agent:orchestrate`, `worktree:manage`, `thread:wakeup`, `approval:request`) require `execution: "sidecar"`.
- A sidecar acknowledges a subset in `capabilities_ack`; every `host.*` call is checked against that grant at runtime and denied with `capability_denied` when missing.
- Adding a capability or raising the execution profile triggers an `access_growth` confirmation on update.

## Host bridge methods

Sidecars may call only the documented `host.*` methods. Common ones include:

- Settings: `host.settings.get`, `host.settings.set`
- Isolated storage: `host.storage.get/set/delete/list` (1 MiB per value, 16 MiB total)
- Providers: `host.providers.list` (never exposes API keys or credentials)
- Workspace context: `host.workspace.read_info`
- Agent Team: `host.agent_team.agents.*`, `host.agent_team.playbooks.list`, `host.agent_team.policy.*`
- Notifications: `host.notifications.show` (rate limited)
- UI refresh: `host.ui.invalidate`

All bridge calls are audited with safe metadata; secret setting values and stored KV values are never written to audit logs.

## Sidecar process boundary

- The sidecar is a child process, not a sandbox. Braid clears the environment except an allowlist, runs with the package root as working directory, manages the process group, and terminates it on disable/uninstall.
- Use `stdin`/`stdout` NDJSON only; `stderr` is not a protocol channel.
- Respect timeouts: 10 s default requests, 2 s deactivation grace, 5 s host callbacks, 16 concurrent requests each direction, 1 MiB maximum frame.
- Oversized frames or undeclared capability acknowledgements are fatal and stop automatic restarts.

## Panel and UI safety

- Workbench CSP is strict (`script-src 'self'`). Panels use native component trees from `ui/*.json` (or sidecar responses); HTML/JS injection and `ui: "html"` are rejected.
- Sanitization limits: depth ≤ 32, ≤ 500 nodes, bounded string fields (64 KiB), ≤ 32 table columns, ≤ 200 table rows, ≤ 100 suggestions, ≤ 200 selector options, action IDs matching `^[a-z0-9][a-z0-9._:-]{1,63}$`.
- Navigation and dialog targets are whitelisted to same-plugin declared settings sections and panels.

## Catalog integrity

- The app reads the catalog over Git, caches a snapshot locally, and never executes plugin code while listing.
- Installation checks out the pinned commit and verifies the deterministic contentHash, execution profile and capabilities before activation.
- A plugin stays bound to the catalog it was installed from; updates resolve from that catalog only.
- A catalog or commit change between review and install/update requires a refreshed review.

## Private or local development

Keep private plugins in your own catalog or local directory. Never put credentials, tokens or passwords in Git URLs.
