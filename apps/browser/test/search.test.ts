import { describe, expect, it } from "vitest";
import { searchIcons } from "../lib/search";
import type { ManifestIcon } from "../lib/types";

const icon = (name: string, category: string, keywords: string[] = [], aliases: string[] = [], description = ""): ManifestIcon => ({
  name,
  id: name,
  category,
  weights: ["regular"],
  description,
  keywords,
  aliases,
});

const icons = [
  icon("StethoscopeIcon", "Health", ["doctor", "medical"], ["clinician"]),
  icon("HeartPulseIcon", "Health", ["heartbeat"], ["cardiology"]),
  icon("PillIcon", "Health", [], ["medication", "tablet"]),
  icon("AlignLeftIcon", "Layout", ["align", "start"], ["align-to-left"]),
  icon("ZoomInIcon", "Layout", ["magnify"], ["magnifying-glass-plus"], "Zoom in or magnify the view"),
  icon("HealthBarIcon", "Layout"),
];
const names = (r: ManifestIcon[]) => r.map((i) => i.name);

describe("searchIcons", () => {
  it("returns everything (in the given category) for an empty query", () => {
    expect(searchIcons(icons, "")).toHaveLength(icons.length);
    expect(names(searchIcons(icons, "  ", "Layout"))).toEqual(["AlignLeftIcon", "ZoomInIcon", "HealthBarIcon"]);
  });

  it("finds by name, with or without the Icon suffix, spaces or casing", () => {
    expect(names(searchIcons(icons, "AlignLeftIcon"))).toEqual(["AlignLeftIcon"]);
    expect(names(searchIcons(icons, "align left"))).toEqual(["AlignLeftIcon"]);
    expect(names(searchIcons(icons, "ALIGNLEFT"))).toEqual(["AlignLeftIcon"]);
  });

  it("finds by alias and keyword synonyms", () => {
    expect(names(searchIcons(icons, "medication"))).toEqual(["PillIcon"]);
    expect(names(searchIcons(icons, "magnifying glass plus"))).toEqual(["ZoomInIcon"]);
    expect(names(searchIcons(icons, "clinician"))).toEqual(["StethoscopeIcon"]);
  });

  it("returns every icon in a category when searching its name, with name matches first", () => {
    const r = names(searchIcons(icons, "health"));
    expect(r.slice(0, 1)).toEqual(["HealthBarIcon"]);
    expect(r.sort()).toEqual(["HealthBarIcon", "HeartPulseIcon", "PillIcon", "StethoscopeIcon"]);
  });

  it("requires every word to match", () => {
    expect(names(searchIcons(icons, "health doctor"))).toEqual(["StethoscopeIcon"]);
    expect(searchIcons(icons, "health zoom")).toEqual([]);
  });

  it("restricts to the selected category", () => {
    expect(names(searchIcons(icons, "health", "Health")).sort()).toEqual(["HeartPulseIcon", "PillIcon", "StethoscopeIcon"]);
  });

  it("ranks name matches above alias, keyword and category matches", () => {
    const ranked = [
      icon("OtherIcon", "Zoom"),
      icon("ZoomTargetIcon", "Layout"),
      icon("AIcon", "Layout", ["zoom"]),
      icon("BIcon", "Layout", [], ["zoom"]),
    ];
    expect(names(searchIcons(ranked, "zoom"))).toEqual(["ZoomTargetIcon", "BIcon", "AIcon", "OtherIcon"]);
  });
});
