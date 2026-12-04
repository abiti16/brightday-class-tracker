import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Clock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { classesQuery } from "@/lib/data";
import { useMe } from "@/lib/session";
import { weeklySchedulesQuery, type WeeklySchedule } from "@/lib/weekly-schedule-data";
import { emptyWeeklySchedule, ownsSchedule, scheduleClock, WEEKDAYS, weeklyScheduleSchema, type WeeklyScheduleForm } from "@/lib/weekly-schedule";
import { programTypesQuery } from "@/lib/program-types-data";
import { availableProgramTypes, canSelectProgramType } from "@/lib/program-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export function WeeklyTimetable() {
  const me = useMe();
  const qc = useQueryClient();
  const { data: classes } = useSuspenseQuery(classesQuery);
  const { data: schedules } = useSuspenseQuery(weeklySchedulesQuery);
  const { data: programTypes } = useSuspenseQuery(programTypesQuery);
  const activeTypes = availableProgramTypes(programTypes);
  const [mine, setMine] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<WeeklySchedule | null>(null);
  const [form, setForm] = useState<WeeklyScheduleForm>(emptyWeeklySchedule);
  const [pendingDelete, setPendingDelete] = useState<WeeklySchedule | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const visible = schedules.filter((s) => !mine || ownsSchedule(s.teacher_id, me?.id));
  const setField = <K extends keyof WeeklyScheduleForm>(key: K, value: WeeklyScheduleForm[K]) => setForm((f) => ({ ...f, [key]: value }));
  function start(row: WeeklySchedule | null) {
    setEditing(row);
    void qc.invalidateQueries({ queryKey: ["program_types"] });
    setForm(row ? { class_id: row.class_id, weekday: row.weekday, start_time: row.start_time.slice(0, 5), program_type: row.program_type, description: row.description } : { ...emptyWeeklySchedule(), program_type: activeTypes[0]?.name ?? "" });
    setError(""); setOpen(true);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || !me) return;
    const parsed = weeklyScheduleSchema.safeParse(form);
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check your schedule fields."); return; }
    if (!canSelectProgramType(programTypes, parsed.data.program_type, editing?.program_type)) { setError("Select an active program type."); return; }
    setBusy(true); setError("");
    try {
      const result = editing
        ? await supabase.from("class_schedules").update(parsed.data).eq("id", editing.id).eq("teacher_id", me.id).select("id").single()
        : await supabase.from("class_schedules").insert({ ...parsed.data, teacher_id: me.id }).select("id").single();
      if (result.error) throw result.error;
      await qc.invalidateQueries({ queryKey: ["class_schedules"] });
      setOpen(false); toast.success(editing ? "Schedule updated" : "Schedule created");
    } catch (err) {
      const failure = err as { code?: string; message?: string };
      setError(failure.code === "23505" ? "You already have this program scheduled for this class, day and time." : failure.message ?? "Could not save the schedule. Try again.");
    } finally { setBusy(false); }
  }
  async function remove() {
    if (!pendingDelete || !me || busy) return;
    setBusy(true); setError("");
    try {
      const { error: failure } = await supabase.from("class_schedules").delete().eq("id", pendingDelete.id).eq("teacher_id", me.id).select("id").single();
      if (failure) throw failure;
      await qc.invalidateQueries({ queryKey: ["class_schedules"] });
      setPendingDelete(null); toast.success("Schedule deleted");
    } catch (err) { setError((err as { message?: string }).message ?? "Could not delete the schedule."); }
    finally { setBusy(false); }
  }
  return <section className="mb-8 border-b pb-8" aria-label="Weekly timetable">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-xl font-bold"><CalendarDays className="size-5 text-primary" />Weekly timetable</h2><p className="mt-1 text-sm text-muted-foreground">{visible.length} scheduled programs</p></div>
      <div className="flex flex-wrap items-center gap-2">
        {me?.role === "admin" && <div className="flex rounded-md border p-1" role="group" aria-label="Schedule ownership"><Button size="sm" variant={mine ? "secondary" : "ghost"} aria-pressed={mine} onClick={() => setMine(true)}>My schedules</Button><Button size="sm" variant={!mine ? "secondary" : "ghost"} aria-pressed={!mine} onClick={() => setMine(false)}>All schedules</Button></div>}
        <Button onClick={() => start(null)} disabled={!classes.length}><Plus />Create Schedule</Button>
      </div>
    </div>
    {!classes.length && <p className="mb-4 text-sm text-muted-foreground">No classes available. {me?.role === "admin" ? "Add a grade and class below to schedule a program." : "Ask your administrator to assign classes to your department."}</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
      {WEEKDAYS.map((day, index) => {
        const programs = visible.filter((s) => s.weekday === index + 1);
        return <div key={day} className="min-w-0" aria-label={`${day} schedules`}>
          <div className="mb-3 flex items-center justify-between border-b pb-2"><h3 className="text-sm font-semibold">{day}</h3><span className="text-xs text-muted-foreground">{programs.length}</span></div>
          <div className="space-y-3">{programs.map((s) => {
            const c = classes.find((item) => item.id === s.class_id);
            return <article key={s.id} className="min-w-0 rounded-md border border-l-2 border-l-primary bg-card p-3 shadow-card">
              <p className="flex items-center gap-1 text-xs font-semibold text-primary"><Clock className="size-3 shrink-0" />{scheduleClock(s.start_time)}</p>
              <h4 className="mt-2 break-words text-sm font-bold">{s.program_type}</h4>
              <p className="mt-1 break-words text-xs">{c ? `${c.grade} – ${c.name}` : "Class unavailable"}</p>
              {c && <p className="mt-1 break-words text-xs text-muted-foreground">{c.department}</p>}
              {s.description && <p className="mt-2 whitespace-pre-wrap break-words text-xs text-muted-foreground">{s.description}</p>}
              {ownsSchedule(s.teacher_id, me?.id) && <div className="mt-2 flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${day} ${s.program_type} at ${scheduleClock(s.start_time)}`} title="Edit schedule" onClick={() => start(s)}><Pencil /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${day} ${s.program_type} at ${scheduleClock(s.start_time)}`} title="Delete schedule" onClick={() => { setError(""); setPendingDelete(s); }}><Trash2 className="text-destructive" /></Button></div>}
            </article>;
          })}{!programs.length && <p className="py-3 text-xs text-muted-foreground">No programs</p>}</div>
        </div>;
      })}
    </div>
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>{editing ? "Edit Schedule" : "Create Schedule"}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="schedule-day">Day</Label><Select value={String(form.weekday)} onValueChange={(v) => setField("weekday", Number(v))} disabled={busy}><SelectTrigger id="schedule-day"><SelectValue /></SelectTrigger><SelectContent>{WEEKDAYS.map((day, i) => <SelectItem key={day} value={String(i + 1)}>{day}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label htmlFor="schedule-time">Starting time</Label><Input id="schedule-time" type="time" required value={form.start_time} disabled={busy} onChange={(e) => setField("start_time", e.target.value)} /></div></div>
        <div className="space-y-2"><Label htmlFor="schedule-class">Grade / Class</Label><Select value={form.class_id} onValueChange={(v) => setField("class_id", v)} disabled={busy}><SelectTrigger id="schedule-class" className="w-full"><SelectValue placeholder="Select a class" /></SelectTrigger><SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-2"><Label htmlFor="schedule-program">Program Type</Label><Select value={form.program_type} onValueChange={(v) => setField("program_type", v)} disabled={busy}><SelectTrigger id="schedule-program" className="w-full"><SelectValue placeholder="Select a program type" /></SelectTrigger><SelectContent>{editing && !activeTypes.some((p) => p.name === editing.program_type) && <SelectItem value={editing.program_type}>{editing.program_type} (inactive · existing schedule)</SelectItem>}{activeTypes.map((p) => <SelectItem key={p.id} value={p.name}>{p.name}</SelectItem>)}</SelectContent></Select>{!activeTypes.length && <p className="text-sm text-muted-foreground">No active program types. Ask an administrator to add or activate one.</p>}</div>
        <div className="space-y-2"><Label htmlFor="schedule-description">Description (optional)</Label><Textarea id="schedule-description" value={form.description} maxLength={1000} disabled={busy} onChange={(e) => setField("description", e.target.value)} /></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy || !canSelectProgramType(programTypes, form.program_type, editing?.program_type)}>{busy ? "Saving…" : "Save Schedule"}</Button></DialogFooter>
      </form>
    </DialogContent></Dialog>
    <AlertDialog open={!!pendingDelete} onOpenChange={(value) => { if (!value && !busy) setPendingDelete(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete schedule?</AlertDialogTitle><AlertDialogDescription>{pendingDelete ? `${WEEKDAYS[pendingDelete.weekday - 1]} · ${scheduleClock(pendingDelete.start_time)} · ${pendingDelete.program_type}. This cannot be undone.` : ""}</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<AlertDialogFooter><Button variant="outline" disabled={busy} onClick={() => setPendingDelete(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? "Deleting…" : "Delete Schedule"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}