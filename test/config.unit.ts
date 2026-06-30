import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const tmp = mkdtempSync(join(tmpdir(), "bannerify-cli-cfg-"));
process.env.XDG_CONFIG_HOME = tmp;

const {
  readConfig,
  setConfigValue,
  getConfigValue,
  deleteConfigValue,
  isValidConfigKey,
  maskValue,
  configPath,
} = await import("../src/lib/config");

describe("config store", () => {
  beforeEach(() => {
    rmSync(tmp, { recursive: true, force: true });
    mkdtempSync(tmp);
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  it("starts empty when no file exists", () => {
    expect(readConfig()).toEqual({});
    expect(existsSync(configPath())).toBe(false);
  });

  it("round-trips a value through set/get", () => {
    setConfigValue("apiKey", "ban_test_1234567890");
    expect(getConfigValue("apiKey")).toBe("ban_test_1234567890");
    expect(readConfig().apiKey).toBe("ban_test_1234567890");
  });

  it("persists real JSON to disk", () => {
    setConfigValue("defaultFormat", "webp");
    const onDisk = JSON.parse(readFileSync(configPath(), "utf8")) as { defaultFormat?: string };
    expect(onDisk.defaultFormat).toBe("webp");
  });

  it("deletes an existing key and reports true", () => {
    setConfigValue("baseUrl", "https://example.com/v1");
    expect(deleteConfigValue("baseUrl")).toBe(true);
    expect(getConfigValue("baseUrl")).toBeUndefined();
  });

  it("reports false when deleting a missing key", () => {
    expect(deleteConfigValue("outputDir")).toBe(false);
  });

  it("validates known config keys", () => {
    expect(isValidConfigKey("apiKey")).toBe(true);
    expect(isValidConfigKey("nope")).toBe(false);
  });

  it("masks the apiKey but not other keys", () => {
    expect(maskValue("apiKey", "ban_test_1234567890")).toBe("ban_****7890");
    expect(maskValue("apiKey", "short")).toBe("s****");
    expect(maskValue("baseUrl", "https://x.co/v1")).toBe("https://x.co/v1");
  });
});
