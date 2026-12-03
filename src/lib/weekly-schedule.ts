import { z } from "zod";

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const PROGRAM_TYPES = ["Lesson", "Prayer", "Bible Study", "Meeting", "Exam", "Other"] as const;
export const weeklyScheduleSchema = z.object({
  class_id: z.string().uuid("Select a class"),
  weekday: z.coerce.number().int().min(1).max(7),
  start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Select a valid starting time"),
  program_type: z.enum(PROGRAM_TYPES),
  description: z.string().trim().max(1000, "Description must be 1,000 characters or fewer"),
});
export type WeeklyScheduleForm = z.infer<typeof weeklyScheduleSchema>;
export const emptyWeeklySchedule = (): WeeklyScheduleForm => ({ class_id: "", weekday: 1, start_time: "08:00", program_type: "Lesson", description: "" });
export function ownsSchedule(teacherId: string, userId: string | undefined) { return teacherId === userId; }
export function scheduleClock(time: string) {
  const hours = Number(time.slice(0, 2));
  return `${hours % 12 || 12}:${time.slice(3, 5)} ${hours >= 12 ? "PM" : "AM"}`;
}