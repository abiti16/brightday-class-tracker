import { z } from "zod";

export const programTypeSchema = z.object({
  name: z.string().trim().min(1, "Enter a program type name").max(50, "Use 50 characters or fewer"),
  description: z.string().trim().max(500, "Use 500 characters or fewer"),
});
export function canManageProgramTypes(role: string | null | undefined, superAdmin: boolean) {
  return role === "admin" || superAdmin;
}
export function availableProgramTypes<T extends { name: string; active: boolean }>(types: T[]) {
  return types.filter((type) => type.active);
}
export function canSelectProgramType(types: { name: string; active: boolean }[], name: string, original?: string) {
  return name === original || types.some((type) => type.active && type.name === name);
}