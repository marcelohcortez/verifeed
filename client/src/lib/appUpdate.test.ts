import { describe, expect, it } from "vitest";
import { isNewerVersion, updateFromRelease } from "./appUpdate";

const asset = (url: string) => ({ tag_name: "v0.2", body: "notes", assets: [{ name: "verifeed-0.2.apk", browser_download_url: url }] });
const good = "https://github.com/marcelohcortez/verifeed/releases/download/v0.2/verifeed-0.2.apk";

describe("in-app update check", () => {
  it("compares version numbers, and never nags a dev build", () => {
    expect(isNewerVersion("v0.2", "0.1.0")).toBe(true);
    expect(isNewerVersion("v0.10", "0.9.0")).toBe(true);
    expect(isNewerVersion("v0.1", "0.1.0")).toBe(false);
    expect(isNewerVersion("v0.2", "dev")).toBe(false);
  });
  it("offers a newer release with its APK", () => {
    expect(updateFromRelease(asset(good), "0.1.0")).toMatchObject({ version: "0.2", apkUrl: good });
  });
  it("ignores download links that point outside this repository's releases", () => {
    expect(updateFromRelease(asset("https://example.com/verifeed-0.2.apk"), "0.1.0")).toBeNull();
  });
});
