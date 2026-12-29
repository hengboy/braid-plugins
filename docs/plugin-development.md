# Braid plugin development standards

This guide is the author-facing standard for plugins published in `braid-plugins`. The host-side contract remains Braid's `docs/plugin-standard.md`; this document focuses on what plugin authors must do and what to watch out for.

## 1. Package and manifest

A plugin is a directory whose root contains `braid-plugin.json`:

```text
plugins/<name>/
├── braid-plugin.json      # Required strict manifest
├── README.md              # Optional; shown in marketplace detail (UTF-8, <= 64 KiB)
├── ui/*.json              # Required for every components panel entry
├── bin/sidecar.mjs        # Required for execution = "sidecar"
└── assets/                # Optional supporting files
```

Manifest essentials:

- `schema` is `"braid-plugin"`.
- `id` matches `^[a-z0-9][a-z0-9-]{1,47}$`; official plugins use `publisher: "braid"` and a `braid.*` qualified key.
- `version` is SemVer and must be bumped for every published release.
- `engines.braid` uses the `>=<major>.<minor>.<patch>` form.
- Unknown manifest keys are rejected. Use the exact field spellings in Braid's standard.
- Optional `license`, `repository` and `homepage` metadata may be set; `repository` and `homepage` must be HTTPS URLs.

## 2. Execution profiles (least privilege)

Pick the lowest profile that solves the problem:

| Profile | Use for | Restrictions |
| --- | --- | --- |
| `data` | Static declarations, skills and prompt/setting data with no runtime behavior | No `main`, panels or privileged capabilities |
| `declarative` | Settings, settings sections, palette/thread/context commands with declarative actions, composer mentions, skills, Team Agent metadata, MCP declarations | No `main`, no panels, no privileged capabilities |
| `sandboxed-ui` | Read-only or lightly interactive panels rendered from native component trees (`ui/*.json`) | No `main`, no plugin JavaScript/HTML is injected into the workbench, no host bridge |
| `sidecar` | Dynamic panels, commands, settings panels or host bridge calls | Requires `main`; every `host.*` call is capability-gated against the acknowledged subset |

Important caveats:

- `panels[].ui` accepts only `"components"`; `"html"` is rejected. Do not rely on embedding arbitrary HTML, iframes or remote scripts.
- Privileged capabilities (`agent:spawn`, `agent:orchestrate`, `worktree:manage`, `thread:wakeup`, `approval:request`) require `sidecar`.
- A sidecar's `activate` response must return `capabilities_ack` as a subset of the manifest's `capabilities`; undeclared or unknown acknowledgements fail activation.
- Sidecars are separate processes without a host filesystem sandbox: they run with the user's privileges. Keep network and filesystem behavior minimal and auditable.

## 3. Package limits and safety

- At most 2,000 files and 50 MiB uncompressed per package.
- No symlinks, absolute paths, `..` traversal, backslashes or unsupported file types.
- `README.md` must be a regular non-symlink UTF-8 file of at most 64 KiB.
- Panel entries must be safe package-relative regular files that exist.
- The sidecar NDJSON protocol enforces 1 MiB frames, bounded in-flight requests and timeouts (10 s request, 2 s deactivate, 5 s callbacks). Respect them and handle `deactivate` within 2 seconds.
- Sidecar environment is allowlisted (`BRAID_PLUGIN_KEY`, `BRAID_PLUGIN_DATA_DIR`, `BRAID_PLUGIN_ROOT`, `PATH`); do not depend on inherited shell state.
- Settings marked `secret` live in `secrets.json` (file mode `0600` on Unix). Never log secrets or return them in panel trees.

## 4. Content hash and consent

- `contentHash` is the SHA-256 over all files in the plugin directory, sorted by relative path (excluding `.git`), using the domain prefix `braid-plugin-tree\0` and per-file framing `<path_len>\0<path>\0<byte_len>\0<bytes>`. Symlinks, traversal, >2,000 files or >50 MiB fail hashing.
- The catalog release's `contentHash` must match the exact plugin directory at the pinned commit.
- Installing a newer release that adds a capability or raises the execution profile triggers Braid's `access_growth` confirmation. Test both blocked and approved flows.
- Settings/form-field or UI-only changes do not trigger `access_growth`, but still change the content hash and require a new release.

## 5. Development and testing

- Validate offline with `braid plugin validate <path>` (also validates `braid-catalog.json`).
- Inspect a package with `braid plugin inspect <path>`.
- Use `braid plugin create <dir> --template <data|declarative|sandboxed-ui|sidecar>` to start from a valid template.
- Load a development package locally (Braid's local install path) before publishing.
- Sidecar plugins should include protocol tests covering `activate`, `panel.render`, `panel.action`, `command.invoke` and `deactivate`; the `tests/` directory contains the Agent Team sidecar suite as a reference.
- Do not execute untrusted plugin code in CI during validation; validation is offline and static.

## 6. Catalog metadata

Each catalog entry contains `id`, `name`, `description`, `categories`, `official`, optional `license`/`repository`/`homepage`, a Git `source` (`kind: "git"`, `url`, `ref`, `path`), and newest-first `releases`. Each release contains `version`, `commit`, `contentHash`, `execution`, `minimumBraid` and `capabilities`. Keep the entry and release metadata aligned with the committed manifest.
