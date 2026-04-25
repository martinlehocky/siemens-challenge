import { describe, expect, it } from "vitest";
import {
  buildVersionDiffRows,
  diffWords,
  extractVersionIds,
  getPreviousVersionItem,
} from "./versionDiff";

describe("versionDiff", () => {
  it("uses previous version as default comparison base", () => {
    const versions = [
      { clauseId: "C01", versionNumber: 1, versionId: "VER-1111111111111111", snapshot: {} },
      { clauseId: "C01", versionNumber: 2, versionId: "VER-2222222222222222", snapshot: {} },
      { clauseId: "C02", versionNumber: 3, versionId: "VER-3333333333333333", snapshot: {} },
    ];

    expect(getPreviousVersionItem(versions[1], versions)?.versionId).toBe(
      "VER-1111111111111111"
    );
  });

  it("marks removed and added word tokens", () => {
    const diff = diffWords("Return data within 10 days", "Return data within 20 days");

    expect(diff.removed.some((part) => part.token.trim() === "10" && part.changed)).toBe(true);
    expect(diff.added.some((part) => part.token.trim() === "20" && part.changed)).toBe(true);
  });

  it("extracts unique version IDs from chat text", () => {
    expect(
      extractVersionIds(
        "Explain VER-aaaaaaaaaaaaaaaa vs VER-bbbbbbbbbbbbbbbb and VER-aaaaaaaaaaaaaaaa"
      )
    ).toEqual(["VER-aaaaaaaaaaaaaaaa", "VER-bbbbbbbbbbbbbbbb"]);
  });

  it("extracts demo colon version IDs", () => {
    expect(
      extractVersionIds(
        "Explain globex-gmbh-playbook:NDA-08:v2 and globex-gmbh-playbook:NDA-08:v3:demo"
      )
    ).toEqual([
      "globex-gmbh-playbook:NDA-08:v2",
      "globex-gmbh-playbook:NDA-08:v3:demo",
    ]);
  });

  it("builds rows only for changed tracked fields", () => {
    const rows = buildVersionDiffRows(
      { positions: { preferred: "Old position" }, red_line: "No" },
      { positions: { preferred: "New position" }, red_line: "No" }
    );

    expect(rows).toEqual([
      { field: "Preferred", from: "Old position", to: "New position" },
    ]);
  });
});
