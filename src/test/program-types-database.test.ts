import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function query<T>(sql: string): T[] {
  const output = execFileSync("lovable", ["supabase", "query", "--json", sql], { encoding: "utf8" });
  return (JSON.parse(output) as { rows: T[] }).rows;
}

describe.runIf(process.env["RUN_DB_SECURITY_TESTS"] === "1")("live managed program types", () => {
  it("does not restrict schedules to the old six names", () => {
    const rows = query<{ name: string }>("select conname as name from pg_constraint where conrelid='public.class_schedules'::regclass and contype='c'");
    expect(rows.some((r) => r.name === "class_schedules_program_type_check")).toBe(false);
    expect(rows.some((r) => r.name === "class_schedules_program_type_name_length")).toBe(true);
  });
  it("enforces case-insensitive name uniqueness including inactive types", () => {
    const rows = query<{ definition: string }>("select indexdef as definition from pg_indexes where schemaname='public' and indexname='program_types_name_unique'");
    expect(rows).toHaveLength(1);
    expect(rows[0]?.definition).toContain("UNIQUE");
    expect(rows[0]?.definition).toContain("lower(btrim(name))");
    expect(rows[0]?.definition).not.toContain("WHERE");
  });
  it("restricts changes to admins and active reads to staff", () => {
    const rows = query<{ cmd: string; roles: string[]; qual: string | null; check: string | null }>("select cmd,array_to_json(roles) as roles,qual,with_check as check from pg_policies where schemaname='public' and tablename='program_types'");
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      expect(row.roles).toEqual(["authenticated"]);
      const predicate = row.cmd === "INSERT" ? row.check : row.qual;
      expect(predicate).toContain("has_role(auth.uid(), 'admin'");
      expect(predicate).toContain("is_super_admin(auth.uid())");
      if (row.cmd === "SELECT") expect(predicate).toContain("active AND is_staff(auth.uid())");
      else expect(predicate).not.toContain("is_staff");
    }
  });
  it("keeps lifecycle and active schedule validation triggers enabled", () => {
    const rows = query<{ name: string; enabled: string }>("select tgname as name,tgenabled as enabled from pg_trigger where not tgisinternal and tgname in ('guard_program_type_lifecycle','validate_class_schedule_program_type')");
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row.enabled).toBe("O");
  });
});