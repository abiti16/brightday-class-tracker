import { execFileSync } from "node:child_process";
import { beforeAll, describe, expect, it } from "vitest";

// Opt-in live database regression checks. No credentials or records are changed.
// Run: RUN_DB_SECURITY_TESTS=1 bunx vitest run src/test/attendance-session-security.test.ts
function query<T>(sql: string): T[] {
  const output = execFileSync("lovable", ["supabase", "query", "--json", sql], { encoding: "utf8" });
  return (JSON.parse(output) as { rows: T[] }).rows;
}

describe.runIf(process.env["RUN_DB_SECURITY_TESTS"] === "1")("live attendance session access", () => {
  let predicate = "";
  beforeAll(() => {
    const rows = query<{ qual: string }>("select qual from pg_policies where schemaname='public' and tablename='attendance_sessions' and policyname='signed-in sessions read'");
    const policy = rows[0];
    if (!policy) throw new Error("Attendance session read policy is missing");
    predicate = policy.qual;
  });
  it("requires assigned department access rather than a signed-in tautology", () => {
    const rows = query<{ roles: string[]; qual: string }>("select array_to_json(roles) as roles,qual from pg_policies where schemaname='public' and tablename='attendance_sessions' and cmd in ('SELECT','ALL')");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.roles).toEqual(["authenticated"]);
      expect(row.qual.trim()).not.toBe("true");
      expect(row.qual).toMatch(/can_access_department|is_super_admin/);
    }
  });
  it("allows authenticated callers to execute both required access checks", () => {
    const rows = query<{ proname: string; allowed: boolean }>("select p.proname,has_function_privilege('authenticated',p.oid,'EXECUTE') as allowed from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('can_access_department','is_own_student_class')");
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.allowed)).toEqual([true, true]);
  });
  it("keeps student access explicitly limited to their linked class department", () => {
    expect(predicate).toContain("is_own_student_class(auth.uid(), c.id)");
    expect(predicate).toContain("c.department_id = attendance_sessions.department_id");
    expect(predicate).toContain("can_access_department(auth.uid(), department_id)");
    expect(predicate.trim()).not.toBe("true");
  });
});