import { describe, expect, it } from "vitest";
import { availableProgramTypes, canManageProgramTypes, canSelectProgramType, programTypeSchema } from "@/lib/program-types";

describe("managed program types", () => {
  const types = [{ name: "Worship", active: true }, { name: "Prayer", active: false }];
  it("allows administrators and super admins to manage types, not teachers", () => {
    expect(canManageProgramTypes("admin", false)).toBe(true);
    expect(canManageProgramTypes(null, true)).toBe(true);
    expect(canManageProgramTypes("teacher", false)).toBe(false);
    expect(canManageProgramTypes("manager", false)).toBe(false);
  });
  it("only offers active types for new schedules", () => {
    expect(availableProgramTypes(types)).toEqual([{ name: "Worship", active: true }]);
    expect(canSelectProgramType(types, "Prayer")).toBe(false);
    expect(canSelectProgramType(types, "Worship")).toBe(true);
    expect(canSelectProgramType(types, "Unknown")).toBe(false);
  });
  it("preserves an inactive type only on its original schedule", () => {
    expect(canSelectProgramType(types, "Prayer", "Prayer")).toBe(true);
    expect(canSelectProgramType(types, "Prayer", "Worship")).toBe(false);
  });
  it("requires a name and permits an optional description", () => {
    expect(programTypeSchema.parse({ name: "  Group Discussion  ", description: "" }).name).toBe("Group Discussion");
    expect(programTypeSchema.safeParse({ name: " ", description: "" }).success).toBe(false);
  });
});