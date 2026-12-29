# Contributing to Braid Plugins

## Ground rules

- Only `braid.*` plugin IDs belong in the official catalog. Keep the reserved `braid` publisher unchanged.
- Every installable release must pin a full 40-character commit SHA and the deterministic `contentHash` of the plugin directory at that commit.
- Do not rewrite published releases. When changing a plugin, bump the manifest `version`, commit, then prepend a new release entry.
- Keep previous releases in `releases` when raising `engines.braid` so older Braid hosts can still install a compatible version.
- Never add secrets, tokens or credentials to the repository or catalog URLs.

## Change workflow

1. Fork or branch from `main`.
2. Add or update a plugin under `plugins/<name>/`.
3. Validate it with `braid plugin validate ./plugins/<name>`.
4. Commit the plugin files first. Release generation reads committed `HEAD`, not uncommitted files.
5. Run `braid plugin release-entry ./plugins/<name>` and insert the printed release object as the first element of that plugin's `releases` array.
6. Validate the catalog with `braid plugin validate ./braid-catalog.json` and `node scripts/check-catalog.mjs`.
7. Open a pull request. CI validates every plugin, the catalog, pinned commits, content hashes and policy constraints.

## Documentation updates

The host-side contract lives in Braid's `docs/plugin-standard.md`. This repository holds author-facing guidance, policies and the release process. If a host capability changes, update both repositories in the same coordinated change.
