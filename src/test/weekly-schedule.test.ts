import { describe, expect, it } from "vitest";
import { emptyWeeklySchedule, ownsSchedule, scheduleClock, weeklyScheduleSchema } from "@/lib/weekly-schedule";

const form = { ...emptyWeeklySchedule(), class_id: "00000000-0000-4000-8000-000000000001", program_type: "Lesson" };
describe("weekly class programs", () => {
  it("accepts every day Monday through Sunday but no day outside the week", () => {
    for (let weekday = 1; weekday <= 7; weekday++) expect(weeklyScheduleSchema.safeParse({ ...form, weekday }).success).toBe(true);
    expect(weeklyScheduleSchema.safeParse({ ...form, weekday: 0 }).success).toBe(false);
    expect(weeklyScheduleSchema.safeParse({ ...form, weekday: 8 }).success).toBe(false);
  });
  it("accepts custom program names and rejects blank names", () => {
    for (const program_type of ["Lesson", "Prayer", "Bible Study", "Meeting", "Exam", "Other", "Worship", "Quiz", "Group Discussion"]) expect(weeklyScheduleSchema.safeParse({ ...form, program_type }).success).toBe(true);
    expect(weeklyScheduleSchema.safeParse({ ...form, program_type: " " }).success).toBe(false);
  });
  it("accepts exact starting times and rejects invalid hours and minutes", () => {
    expect(weeklyScheduleSchema.safeParse({ ...form, start_time: "11:37" }).success).toBe(true);
    expect(weeklyScheduleSchema.safeParse({ ...form, start_time: "24:00" }).success).toBe(false);
    expect(weeklyScheduleSchema.safeParse({ ...form, start_time: "08:60" }).success).toBe(false);
  });
  it("requires a class and permits an omitted description as an empty field", () => {
    expect(weeklyScheduleSchema.safeParse(form).success).toBe(true);
    expect(weeklyScheduleSchema.safeParse({ ...form, class_id: "" }).success).toBe(false);
  });
  it("only lets the creator manage a schedule", () => {
    expect(ownsSchedule("teacher-a", "teacher-a")).toBe(true);
    expect(ownsSchedule("teacher-a", "teacher-b")).toBe(false);
    expect(ownsSchedule("teacher-a", undefined)).toBe(false);
  });
  it("displays morning, noon and afternoon times correctly", () => {
    expect(scheduleClock("08:00:00")).toBe("8:00 AM");
    expect(scheduleClock("12:00:00")).toBe("12:00 PM");
    expect(scheduleClock("14:00:00")).toBe("2:00 PM");
  });
});