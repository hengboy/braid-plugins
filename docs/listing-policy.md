# Braid plugin listing policy

These rules apply to every plugin listed in the official Braid catalog and distributed through this repository.

## Free to install and use

- A listed plugin must be free to install and use.
- No paywalls, license keys, trials or features locked behind a purchase or subscription.
- A plugin may connect to a paid service the user already has (such as their own API account).

## Publisher identity

- The official catalog reserves the `braid` publisher and `braid.*` ids for plugins maintained in this repository.
- Do not use another person's, company's or product's name, logo or brand in a way that suggests they made or endorse your plugin.
- Do not declare capabilities or metadata that misrepresent the plugin's behavior.

## Safe code

- No malware and nothing that harms the user's machine, files, accounts or data.
- No obfuscated or minified code intended to hide behavior. Bundled output is allowed only when the source is in this repository.
- No tracking, analytics, telemetry or data collection about the user.
- No secrets, tokens or private credentials committed to the repository or embedded in packages.
- Sidecars run with the user's privileges; minimize filesystem and network access and request only capabilities you actually use.

## No explicit content

Names, descriptions, icons, covers and screenshots must not contain sexual, violent or otherwise explicit content.

## Reports and removal

Anyone can report a plugin. A plugin that breaks these rules is removed from the catalog; commit history and existing installed copies may be revoked or disabled by Braid's safety mechanisms in a future release. Maintainers may reject or remove a listing that violates these rules without notice.
