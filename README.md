# Braid Plugins

Official plugin repository for [Braid](https://github.com/hengboy/braid).

The repository root contains the official catalog `braid-catalog.json`. Every catalog entry points to a plugin directory in this repository through a Git source and pins each installable release to an exact commit and deterministic content hash.

## Repository layout

```text
braid-catalog.json          # Official catalog (catalogVersion 1)
plugins/<plugin>/           # Plugin packages (braid-plugin.json at each root)
docs/                       # Development standards, releasing guide, policies and checklist
schemas/                    # JSON Schemas for editor completion
scripts/                    # Catalog integrity checks used locally and in CI
tests/                      # Plugin-sidecar regression tests
```

## Install and update flow

1. Braid reads the catalog from `https://github.com/hengboy/braid-plugins.git` at branch `main`.
2. It caches a catalog snapshot locally and refreshes it manually or when stale.
3. Installing a plugin checks out the release's pinned `commit`, installs only `source.path`, and verifies `contentHash`, `execution` and `capabilities` before activation.
4. A plugin stays bound to the catalog it was installed from. Later updates use that catalog's newest compatible release.

## Development

Start with [docs/plugin-development.md](docs/plugin-development.md). The short release loop is:

```sh
# 1. Create and validate a plugin
braid plugin create ./plugins/my-plugin --template declarative
braid plugin validate ./plugins/my-plugin

# 2. Commit the plugin before generating its catalog entry
git add plugins/my-plugin
git commit -m "feat(plugin): 新增 my-plugin"

# 3. Generate the release entry from committed HEAD
braid plugin release-entry ./plugins/my-plugin

# 4. Insert the entry at the front of the plugin's releases in braid-catalog.json
braid plugin validate ./braid-catalog.json
node scripts/check-catalog.mjs
```

See [docs/releasing.md](docs/releasing.md) for the complete release and review process.

## Policies

- [Plugin listing policy](docs/listing-policy.md)
- [Security, permissions and sidecar notes](docs/security-and-permissions.md)
- [Review checklist](docs/review-checklist.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)

Only the `braid` publisher namespace is reserved for official plugins in this catalog. Third-party plugins should use their own publisher namespace and a separate catalog for now.
