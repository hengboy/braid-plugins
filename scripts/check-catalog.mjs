// Verify braid-catalog.json against committed plugin trees in this repository.
// Usage: node scripts/check-catalog.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = resolve(root, "braid-catalog.json");
const EXPECTED_URL = "https://github.com/hengboy/braid-plugins.git";
const EXPECTED_REF = "main";
const OFFICIAL_PUBLISHER = "braid";
const CAPABILITIES = new Set([
  "thread:read",
  "thread:wakeup",
  "agent:spawn",
  "agent:orchestrate",
  "worktree:manage",
  "approval:request",
  "workspace:read",
  "storage:own",
  "settings:own",
  "mcp:register",
  "notifications:show",
  "providers:read"
]);
const EXECUTIONS = new Set(["data", "declarative", "sandboxed-ui", "sidecar"]);
const MAX_FILES = 2000;
const MAX_BYTES = 50 * 1024 * 1024;

const errors = [];
const fail = (message) => errors.push(message);

function git(args, options = {}) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: options.encoding ?? "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"]
  });
}

function parseCatalog() {
  let catalog;
  try {
    catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
  } catch (error) {
    fail(`cannot parse braid-catalog.json: ${error.message}`);
    return null;
  }
  if (catalog.schema !== "braid-catalog") fail("schema must be braid-catalog");
  if (catalog.catalogVersion !== 1) fail("catalogVersion must be 1");
  if (typeof catalog.name !== "string" || catalog.name.trim() === "") fail("name must be non-empty");
  if (typeof catalog.owner !== "string" || catalog.owner.trim() === "") fail("owner must be non-empty");
  if (!Array.isArray(catalog.plugins) || catalog.plugins.length === 0) {
    fail("plugins must be a non-empty array");
    return catalog;
  }
  return catalog;
}

function pluginFilesAt(commit, path) {
  const args = ["ls-tree", "-r", "-z", commit];
  if (path) args.push("--", path);
  const raw = git(args).split("\0").filter(Boolean);
  const files = [];
  for (const line of raw) {
    const tab = line.indexOf("\t");
    if (tab < 0) continue;
    const [mode, type, sha] = line.slice(0, tab).split(" ");
    let filePath = line.slice(tab + 1);
    if (path) {
      if (!filePath.startsWith(`${path}/`)) fail(`unexpected tree path ${filePath}`);
      filePath = filePath.slice(path.length + 1);
    }
    if (type !== "blob" || (mode !== "100644" && mode !== "100755")) {
      fail(`unsupported non-regular entry ${filePath} (${mode} ${type})`);
      continue;
    }
    files.push({ path: filePath, sha });
  }
  return files.sort((left, right) =>
    Buffer.compare(Buffer.from(left.path, "utf8"), Buffer.from(right.path, "utf8"))
  );
}

function hashPluginTree(commit, path) {
  const files = pluginFilesAt(commit, path);
  if (files.length > MAX_FILES) fail(`plugin at ${path} exceeds ${MAX_FILES} files`);
  const hash = createHash("sha256");
  hash.update("braid-plugin-tree\0");
  let total = 0;
  for (const file of files) {
    const bytes = execFileSync("git", ["cat-file", "blob", file.sha], {
      cwd: root,
      maxBuffer: MAX_BYTES
    });
    total += bytes.length;
    if (total > MAX_BYTES) fail(`plugin at ${path} exceeds ${MAX_BYTES} bytes`);
    const pathBytes = Buffer.from(file.path, "utf8");
    hash.update(`${pathBytes.length}\0`);
    hash.update(pathBytes);
    hash.update("\0");
    hash.update(`${bytes.length}\0`);
    hash.update(bytes);
  }
  return { hash: hash.digest("hex"), files };
}

function manifestAt(commit, path) {
  const file = path ? `${path}/braid-plugin.json` : "braid-plugin.json";
  try {
    return JSON.parse(git(["show", `${commit}:${file}`]));
  } catch (error) {
    fail(`cannot read committed ${file} at ${commit}: ${error.message}`);
    return null;
  }
}

const catalog = parseCatalog();
if (catalog && Array.isArray(catalog.plugins)) {
  const seen = new Set();
  for (const entry of catalog.plugins) {
    const id = entry?.id;
    if (typeof id !== "string" || !id.includes(".")) {
      fail(`invalid plugin id: ${JSON.stringify(id)}`);
      continue;
    }
    if (seen.has(id)) fail(`duplicate plugin id ${id}`);
    seen.add(id);
    const [publisher] = id.split(".");
    if (publisher !== OFFICIAL_PUBLISHER) {
      fail(`${id}: official catalog only accepts publisher ${OFFICIAL_PUBLISHER}`);
    }
    const source = entry.source ?? {};
    if (source.kind !== "git") fail(`${id}: source.kind must be git`);
    if (source.url !== EXPECTED_URL) fail(`${id}: source.url must be ${EXPECTED_URL}`);
    if (source.ref !== EXPECTED_REF) fail(`${id}: source.ref must be ${EXPECTED_REF}`);
    const path = source.path ?? "";
    if (path.startsWith("/") || path.includes("\\") || path.split("/").includes("..")) {
      fail(`${id}: unsafe source.path ${JSON.stringify(path)}`);
    }
    if (!Array.isArray(entry.releases) || entry.releases.length === 0) {
      fail(`${id}: at least one release is required`);
      continue;
    }
    const releaseVersions = new Set();
    for (const release of entry.releases) {
      if (!/^[0-9a-f]{40}$/.test(release.commit ?? "")) {
        fail(`${id}@${release.version}: commit must be a full 40-char SHA`);
        continue;
      }
      if (!/^[0-9a-f]{64}$/.test(release.contentHash ?? "")) {
        fail(`${id}@${release.version}: contentHash must be a 64-char hex digest`);
      }
      if (!EXECUTIONS.has(release.execution)) fail(`${id}@${release.version}: invalid execution`);
      if (!/^\d+\.\d+\.\d+$/.test(release.minimumBraid ?? "")) {
        fail(`${id}@${release.version}: invalid minimumBraid`);
      }
      if (releaseVersions.has(release.version)) fail(`${id}: duplicate release ${release.version}`);
      releaseVersions.add(release.version);
      if (!Array.isArray(release.capabilities)) fail(`${id}@${release.version}: capabilities must be an array`);
      else {
        for (const capability of release.capabilities) {
          if (!CAPABILITIES.has(capability)) fail(`${id}@${release.version}: unknown capability ${capability}`);
        }
      }
      try {
        git(["cat-file", "-e", `${release.commit}^{commit}`]);
      } catch {
        fail(`${id}@${release.version}: commit ${release.commit} is not reachable in this repository`);
        continue;
      }
      const hashed = hashPluginTree(release.commit, path);
      if (hashed.hash !== release.contentHash) {
        fail(`${id}@${release.version}: contentHash ${release.contentHash} does not match committed tree ${hashed.hash}`);
      }
      const manifest = manifestAt(release.commit, path);
      if (!manifest) continue;
      if (`${manifest.publisher}.${manifest.id}` !== id) {
        fail(`${id}@${release.version}: manifest identity is ${manifest.publisher}.${manifest.id}`);
      }
      if (manifest.version !== release.version) {
        fail(`${id}@${release.version}: manifest version is ${manifest.version}`);
      }
      if (manifest.execution !== release.execution) {
        fail(`${id}@${release.version}: manifest execution is ${manifest.execution}`);
      }
      const manifestCapabilities = [...(manifest.capabilities ?? [])].sort();
      const releaseCapabilities = [...(release.capabilities ?? [])].sort();
      if (JSON.stringify(manifestCapabilities) !== JSON.stringify(releaseCapabilities)) {
        fail(`${id}@${release.version}: capabilities differ from manifest`);
      }
    }
    if (typeof entry.official !== "boolean") fail(`${id}: official must be boolean`);
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`error: ${error}`);
  process.exit(1);
}
console.log(`braid-catalog.json: ok (${catalog.plugins.length} plugins)`);
