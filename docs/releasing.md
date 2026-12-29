# Releasing plugins

A release has two parts: the plugin source commit and the catalog entry that pins that commit.

## Prerequisites

- A configured Braid CLI (`braid plugin ...`) matching the target host.
- Git with a clean working tree for the plugin files to be released.
- A clone of this repository with push access.

## Step 1: Validate and commit the plugin

```sh
braid plugin validate ./plugins/my-plugin
git add plugins/my-plugin
git commit -m "feat(plugin): 新增 my-plugin"
```

Uncommitted changes are never included in a release. `release-entry` reads the committed `HEAD` tree.

## Step 2: Generate the catalog release entry

```sh
braid plugin release-entry ./plugins/my-plugin
# machine-readable form:
braid plugin release-entry ./plugins/my-plugin --json
```

The command prints the plugin's directory (for `source.path`) and a release object:

```json
{
  "version": "1.1.0",
  "commit": "<full 40-character commit SHA>",
  "contentHash": "<deterministic content hash>",
  "execution": "sidecar",
  "minimumBraid": "0.1.0",
  "capabilities": ["thread:read", "settings:own"]
}
```

## Step 3: Update `braid-catalog.json`

- For a new version of an existing plugin, prepare a new commit containing the plugin change, then insert the new release object **first** in the existing `releases` array. Keep previous releases so older Braid versions remain supported.
- For a brand-new plugin, add a new entry with a unique `braid.*` id, Git `source` (`kind: "git"`, `url: "https://github.com/hengboy/braid-plugins.git"`, `ref: "main"`, `path: "plugins/my-plugin"`) and the generated release.
- Do not edit or delete published release entries; publish a new commit and version instead.

## Step 4: Validate locally

```sh
braid plugin validate ./plugins/my-plugin
braid plugin validate ./braid-catalog.json
node scripts/check-catalog.mjs
```

`check-catalog.mjs` verifies that every pinned commit exists in this repository, every content hash matches the committed plugin directory, and manifest version/execution/capabilities match the release entry.

## Step 5: Commit the catalog and push

```sh
git add braid-catalog.json
git commit -m "chore(catalog): 发布 my-plugin 1.1.0"
git push origin main
```

Braid users see the new listing after they refresh the catalog (or after their cached snapshot becomes stale and is refreshed automatically).

## Updating compatibility floors

Raise `engines.braid` only to the newest Braid version that supports the fields you use, and set `minimumBraid` to that floor in the release entry. Keep older releases in the catalog so users on older hosts still receive a compatible version.
