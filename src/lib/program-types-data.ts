import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ProgramType = Database["public"]["Tables"]["program_types"]["Row"];
export const programTypesQuery = queryOptions({
  queryKey: ["program_types"],
  refetchInterval: 15000,
  refetchOnWindowFocus: "always",
  queryFn: async () => {
    const rows: ProgramType[] = [];
    for (let page = 0; ; page++) {
      const { data, error } = await supabase.from("program_types").select("*").order("name").order("id").range(page * 1000, page * 1000 + 999);
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) return rows;
    }
  },
});