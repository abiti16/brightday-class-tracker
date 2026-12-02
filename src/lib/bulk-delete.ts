import { supabase } from "@/integrations/supabase/client";

export async function deleteRows(table: "students" | "classes" | "grades" | "departments" | "attendance", ids: string[]) {
  const unique = [...new Set(ids)];
  if (!unique.length) throw new Error("Select at least one record.");
  const { data, error } = await supabase.from(table).delete().in("id", unique).select("id");
  if (error) {
    if (table === "departments" && error.code === "23503") throw new Error("Move classes and remove staff assignments from these departments before deleting them.");
    throw error;
  }
  if ((data?.length ?? 0) !== unique.length) throw new Error("Some records were already removed or you do not have permission. Refresh the list before trying again.");
}
