import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "..");

describe("official plugin catalog", () => {
  it("lists only plugin packages present in this repository", () => {
    const catalog = JSON.parse(
      readFileSync(resolve(root, "braid-catalog.json"), "utf8"),
    ) as {
      plugins: Array<{
        id: string;
        source: { path: string };
        releases: Array<{ version: string }>;
      }>;
    };
    expect(catalog.plugins.length).toBeGreaterThan(0);
    for (const plugin of catalog.plugins) {
      expect(plugin.id).not.toBe("braid.agent-team");
      expect(existsSync(resolve(root, plugin.source.path, "braid-plugin.json"))).toBe(true);
      expect(plugin.releases.length).toBeGreaterThan(0);
    }
  });
});
