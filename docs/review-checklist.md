# Pull request and release review checklist

## Manifest and identity

- [ ] `braid-plugin.json` passes `braid plugin validate <dir>` with `valid: true`.
- [ ] Plugin id uses the reserved `braid` publisher only for official plugins; no duplicate entry id in `braid-catalog.json`.
- [ ] `version` is SemVer and was bumped for every change since the previous release.
- [ ] `engines.braid` matches the newest feature used and is satisfied by the target host.

## Package safety

- [ ] No symlinks, absolute paths, `..` traversal, binaries with unclear origin or committed secrets.
- [ ] Package stays within 2,000 files and 50 MiB uncompressed.
- [ ] `README.md` is UTF-8, regular, non-symlink and ≤ 64 KiB.
- [ ] Sidecar entry is in the package and executable/scriptable as required.
- [ ] Sidecar handles `deactivate` within 2 seconds and never logs secrets.

## UI and permissions

- [ ] Execution profile is the lowest that fits (`data` → `declarative` → `sandboxed-ui` → `sidecar`).
- [ ] Capabilities are minimal and every capability is actually used.
- [ ] No `ui: "html"`, remote scripts or inline code injection.
- [ ] UI trees stay within sanitization limits and use valid action IDs and same-plugin navigation targets.
- [ ] Access-growth changes (new capability or higher execution profile) are called out in the PR description.

## Catalog and release

- [ ] Plugin files were committed before generating the release entry.
- [ ] Release entry contains the full 40-character `commit` and 64-character `contentHash` from committed `HEAD`.
- [ ] New release is first in `releases`; previous releases remain listed for older hosts.
- [ ] `braid plugin validate ./braid-catalog.json` passes.
- [ ] `node scripts/check-catalog.mjs` passes.
- [ ] Catalog `source.url` is `https://github.com/hengboy/braid-plugins.git`, `ref` is `main`, and `path` is `plugins/<name>`.
- [ ] Listing policy and security notes were reviewed.

## Tests

- [ ] Plugin validation and sidecar protocol tests pass for sidecar plugins.
- [ ] New user-visible behavior or permissions are covered by tests.
- [ ] CI is green.
