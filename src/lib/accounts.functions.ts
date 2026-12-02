import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertAccountDeletionAllowed } from "@/lib/bulk-selection";

export const deleteAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ ids: z.array(z.string().uuid()).min(1) }).parse(input))
  .handler(async ({ data, context }) => {
    const caller = await context.supabase.rpc("is_super_admin", { _user: context.userId });
    if (caller.error || !caller.data) throw new Error("Only the super admin can delete registered accounts.");
    const ids = [...new Set(data.ids)];
    const protectedIds: string[] = [];
    for (const id of ids) {
      const check = await context.supabase.rpc("is_super_admin", { _user: id });
      if (check.error) throw new Error("Could not check account protection. Nothing was deleted.");
      if (check.data) protectedIds.push(id);
    }
    assertAccountDeletionAllowed(true, context.userId, ids, protectedIds);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const deleted: string[] = [];
    const failed: string[] = [];
    for (const id of ids) {
      const result = await supabaseAdmin.auth.admin.deleteUser(id);
      if (result.error) failed.push(id);
      else deleted.push(id);
    }
    return { deleted, failed };
  });