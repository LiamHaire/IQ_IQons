import { describe, expect, it } from "vitest";
import { matchRequired } from "../lib/coverage-match";
import type { ManifestIcon, RequiredIcon } from "../lib/types";

const icon = (id: string, extra: Partial<ManifestIcon> = {}): ManifestIcon => ({
  name: id.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("") + "Icon",
  id, category: "Test", weights: ["regular"], description: "", keywords: [], aliases: [], replaces: [], ...extra,
});
const req = (name: string): RequiredIcon => ({ name, phosphor: name.replace(/Icon$/, ""), uses: 1, scope: "product" });

describe("matchRequired", () => {
  const manifest = [
    icon("cross", { aliases: ["x", "close"] }),
    icon("alert", { aliases: ["warning-circle"] }),
    icon("download"),
    icon("search", { keywords: ["magnifying glass"] }),
    icon("trash", { replaces: ["TrashSimpleIcon"] }),
    icon("check"),
  ];

  it("matches the same name exactly", () => {
    expect(matchRequired(req("CheckIcon"), manifest).exact?.via).toBe("name");
  });

  it("matches a declared replaces exactly", () => {
    expect(matchRequired(req("TrashSimpleIcon"), manifest).exact?.via).toBe("replaces");
  });

  it("suggests an icon whose alias is the Phosphor name", () => {
    const m = matchRequired(req("XIcon"), manifest);
    expect(m.exact).toBeNull();
    expect(m.suggested.map((s) => [s.icon.name, s.via])).toEqual([["CrossIcon", "alias"]]);
    expect(matchRequired(req("WarningCircleIcon"), manifest).suggested[0].icon.name).toBe("AlertIcon");
  });

  it("drops Phosphor's Simple suffix when looking for an id", () => {
    expect(matchRequired(req("DownloadSimpleIcon"), manifest).suggested[0]).toMatchObject({ via: "id" });
  });

  it("suggests by keyword, after id and alias", () => {
    expect(matchRequired(req("MagnifyingGlassIcon"), manifest).suggested[0]).toMatchObject({ via: "keyword" });
  });

  it("suggests nothing for an unrelated name", () => {
    expect(matchRequired(req("HeadsetIcon"), manifest)).toEqual({ exact: null, suggested: [] });
  });
});
