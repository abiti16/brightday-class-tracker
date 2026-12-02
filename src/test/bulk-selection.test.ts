import { describe, expect, it } from "vitest";
import { confirmsDeletion, toggleSelection, visibleSelection } from "@/lib/bulk-selection";

describe("bulk deletion safeguards", () => {
  it("excludes hidden and stale records after filtering", () => {
    expect(visibleSelection(["s1", "s2", "gone"], ["s2", "s3"])).toEqual(["s2"]);
  });
  it("selects each record only once and can deselect it", () => {
    expect(toggleSelection(["s1"], "s1", true)).toEqual(["s1"]);
    expect(toggleSelection(["s1", "s2"], "s1", false)).toEqual(["s2"]);
  });
  it("requires the exact nonzero record count before deleting", () => {
    expect(confirmsDeletion("3", 3)).toBe(true);
    expect(confirmsDeletion("2", 3)).toBe(false);
    expect(confirmsDeletion("", 3)).toBe(false);
    expect(confirmsDeletion("0", 0)).toBe(false);
  });
});