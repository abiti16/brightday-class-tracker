import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type WeeklySchedule = Database["public"]["Tables"]["class_schedules"]["Row"];
export const weeklySchedulesQuery = queryOptions({
  queryKey: ["class_schedules"],
  queryFn: async () => {
    const rows: WeeklySchedule[] = [];
    for (let page = 0; ; page++) {
      const { data, error } = await supabase.from("class_schedules").select("*")
        .order("weekday").order("start_time").order("id").range(page * 1000, page * 1000 + 999);
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) return rows;
    }
  },
});