import { describe, expect, it } from "vitest";
import { assertAccountDeletionAllowed } from "@/lib/bulk-selection";

describe("account deletion permissions", () => {
  it("rejects non-super-admin callers", () => {
    expect(() => assertAccountDeletionAllowed(false, "owner", ["teacher"], [])).toThrow("Only the super admin");
  });
  it("protects the current account", () => {
    expect(() => assertAccountDeletionAllowed(true, "owner", ["teacher", "owner"], [])).toThrow("cannot be deleted");
  });
  it("protects every super admin, not just the caller", () => {
    expect(() => assertAccountDeletionAllowed(true, "owner", ["teacher", "other-owner"], ["other-owner"])).toThrow("cannot be deleted");
  });
  it("permits deletion of other registered accounts by the super admin", () => {
    expect(() => assertAccountDeletionAllowed(true, "owner", ["teacher", "student"], ["owner"])).not.toThrow();
  });
});