import type { FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { FileSpreadsheet, FileText, Plus, Trash2, UserPlus, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { classesQuery, departmentsQuery, gradesQuery, nameSchema, sessionsQuery, studentsQuery } from "@/lib/data";
import { SCHEDULE_HEAD, classScheduleRows, scheduleBody, scheduleSummary } from "@/lib/class-schedule";
import { exportExcel, exportPdf } from "@/lib/export";
import { useMe } from "@/lib/session";
import { PageHeader } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { BulkDelete, useBulkSelection } from "@/components/BulkDelete";
import { deleteRows } from "@/lib/bulk-delete";
import { weeklySchedulesQuery } from "@/lib/weekly-schedule-data";
import { WeeklyTimetable } from "@/components/WeeklyTimetable";
import { programTypesQuery } from "@/lib/program-types-data";

export const Route = createFileRoute("/_authenticated/classes")({
  head: () => ({ meta: [{ title: "Classes & Weekly Schedules – Attendly" }, { name: "description", content: "Manage classes and teacher-owned weekly programs, days and starting times." }, { property: "og:title", content: "Classes & Weekly Schedules – Attendly" }, { property: "og:description", content: "Manage classes and teacher-owned weekly programs, days and starting times." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context: { queryClient: q } }) =>
    Promise.all([q.ensureQueryData(classesQuery), q.ensureQueryData(gradesQuery), q.ensureQueryData(studentsQuery), q.ensureQueryData(departmentsQuery), q.ensureQueryData(sessionsQuery), q.ensureQueryData(weeklySchedulesQuery), q.ensureQueryData(programTypesQuery)]),
  component: ClassesPage,
});

function ClassesPage() {
  const isAdmin = useMe()?.role === "admin";
  const { data: grades } = useSuspenseQuery(gradesQuery);
  const { data: classes } = useSuspenseQuery(classesQuery);
  const { data: students } = useSuspenseQuery(studentsQuery);
  const { data: departments } = useSuspenseQuery(departmentsQuery);
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const qc = useQueryClient();
  const [gradeName, setGradeName] = useState("");
  const [className, setClassName] = useState("");
  const [classGrade, setClassGrade] = useState("");
  const [classDepartment, setClassDepartment] = useState("");
  const [assignTo, setAssignTo] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const classSelection = useBulkSelection(classes.map((c) => c.id));
  const gradeSelection = useBulkSelection(grades.map((g) => g.id));
  async function removeSelected(table: "classes" | "grades", ids: string[]) {
    if (!isAdmin) throw new Error("Administrator permission required.");
    try { await deleteRows(table, ids); }
    finally { await qc.invalidateQueries(); }
    toast.success(`${ids.length} ${table} deleted`);
  }

  const refresh = () => ["grades", "classes", "students"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  async function addGrade(e: FormEvent) {
    e.preventDefault();
    const r = nameSchema.safeParse(gradeName);
    if (!r.success) { toast.error(r.error.issues[0]?.message ?? "Invalid"); return; }
    const { error } = await supabase.from("grades").insert({ name: r.data });
    if (error) { toast.error(error.code === "23505" ? "That grade already exists" : error.message); return; }
    toast.success("Grade created");
    setGradeName("");
    refresh();
  }
  async function addClass(e: FormEvent) {
    e.preventDefault();
    if (!classGrade || !classDepartment) { toast.error("Select a grade and department"); return; }
    const r = nameSchema.safeParse(className);
    if (!r.success) { toast.error(r.error.issues[0]?.message ?? "Invalid"); return; }
    const { error } = await supabase.from("classes").insert({ name: r.data, grade_id: classGrade, department_id: classDepartment });
    if (error) { toast.error(error.code === "23505" ? "That class already exists in this grade" : error.message); return; }
    toast.success("Class created");
    setClassName("");
    refresh();
  }
  async function del(table: "grades" | "classes", id: string, label: string) {
    if (!confirm(`Delete ${label}? Students in it become unassigned.`)) return;
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    refresh();
  }
  async function assign() {
    if (!assignTo || !picked.length) { toast.error("Select at least one student"); return; }
    const { error } = await supabase.from("students").update({ class_id: assignTo }).in("id", picked);
    if (error) { toast.error(error.message); return; }
    toast.success(`${picked.length} student(s) assigned`);
    setAssignTo(null);
    setPicked([]);
    refresh();
  }

  const target = classes.find((c) => c.id === assignTo);

  async function assignDepartment(id: string, department_id: string) {
    const { error } = await supabase.from("classes").update({ department_id }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Class department updated");
    await qc.invalidateQueries();
  }

  function exportSchedule(type: "pdf" | "xlsx") {
    const rows = classScheduleRows(classes, sessions, students);
    if (!rows.length) { toast.error("No classes to export yet."); return; }
    const [head, body] = [SCHEDULE_HEAD, scheduleBody(rows)];
    if (type === "pdf") exportPdf("Class schedule", scheduleSummary(rows), head, body);
    else exportExcel("Class schedule", head, body);
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Classes" description={`${grades.length} grades · ${classes.length} classes`}>
        <Button variant="outline" onClick={() => exportSchedule("pdf")}><FileText /> PDF</Button>
        <Button variant="outline" onClick={() => exportSchedule("xlsx")}><FileSpreadsheet /> Excel</Button>
      </PageHeader>
      <WeeklyTimetable />
      {isAdmin && (
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          <form onSubmit={addGrade} className="flex gap-2 rounded-xl border bg-card p-4 shadow-card">
            <Input placeholder="New grade, e.g. Grade 12" value={gradeName} onChange={(e) => setGradeName(e.target.value)} />
            <Button type="submit"><Plus /> Grade</Button>
          </form>
          <form onSubmit={addClass} className="flex flex-wrap gap-2 rounded-xl border bg-card p-4 shadow-card">
            <Select value={classGrade} onValueChange={setClassGrade}>
              <SelectTrigger className="sm:w-40"><SelectValue placeholder="Grade" /></SelectTrigger>
              <SelectContent>{grades.map((g) => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={classDepartment} onValueChange={setClassDepartment}>
              <SelectTrigger className="sm:w-44" aria-label="New class department"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent>{departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Class name, e.g. Section C" value={className} onChange={(e) => setClassName(e.target.value)} />
            <Button type="submit"><Plus /> Class</Button>
          </form>
        </div>
      )}
      {isAdmin && <>
        <h2 className="text-sm font-semibold">Classes</h2>
        <BulkDelete noun="classes" ids={classes.map((c) => c.id)} selection={classSelection} warning="Students and saved attendance remain, but their class assignments are removed." onDelete={(ids) => removeSelected("classes", ids)} />
        <h2 className="text-sm font-semibold">Grades</h2>
        <BulkDelete noun="grades" ids={grades.map((g) => g.id)} selection={gradeSelection} warning="This also deletes every class in the selected grades. Students and saved attendance remain, with class assignments removed." onDelete={(ids) => removeSelected("grades", ids)} />
      </>}
      <div className="space-y-6">
        {grades.map((g) => (
          <section key={g.id}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">{isAdmin && <Checkbox aria-label={`Select grade ${g.name}`} checked={gradeSelection.checked(g.id)} onCheckedChange={(v) => gradeSelection.toggle(g.id, v === true)} />}{g.name}</h2>
              {isAdmin && <Button size="sm" variant="ghost" onClick={() => del("grades", g.id, g.name)}><Trash2 className="text-destructive" /> Delete grade</Button>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {classes.filter((c) => c.grade_id === g.id).map((c) => {
                const members = students.filter((s) => s.class_id === c.id);
                return (
                  <Card key={c.id} className="shadow-card">
                    <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">{isAdmin && <Checkbox aria-label={`Select class ${c.label}`} checked={classSelection.checked(c.id)} onCheckedChange={(v) => classSelection.toggle(c.id, v === true)} />}{c.name}</CardTitle>
                      <span className="flex items-center gap-1 text-sm text-muted-foreground"><Users className="size-4" />{members.length}</span>
                    </CardHeader>
                    <CardContent>
                      {isAdmin ? <div className="mb-3"><Select value={c.department_id ?? "unassigned"} onValueChange={(v) => assignDepartment(c.id, v)}>
                        <SelectTrigger aria-label={`Department for ${c.label}`}><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="unassigned" disabled>Unassigned department</SelectItem>{departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
                      </Select></div> : <p className="mb-3 text-sm font-medium text-primary">{c.department}</p>}
                      <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
                        {members.slice(0, 4).map((m) => m.full_name).join(", ") || "No students yet"}
                        {members.length > 4 && ` +${members.length - 4} more`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="outline"><Link to="/students" search={{ class: c.id }}>View students</Link></Button>
                        {isAdmin && <Button size="sm" variant="secondary" onClick={() => { setPicked([]); setAssignTo(c.id); }}><UserPlus /> Assign</Button>}
                        {isAdmin && <Button size="icon" variant="ghost" aria-label="Delete class" onClick={() => del("classes", c.id, c.label)}><Trash2 className="text-destructive" /></Button>}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
              {classes.every((c) => c.grade_id !== g.id) && <p className="text-sm text-muted-foreground">No classes in this grade.</p>}
            </div>
          </section>
        ))}
      </div>

      <Dialog open={!!assignTo} onOpenChange={(o) => !o && setAssignTo(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Assign students to {target?.label}</DialogTitle></DialogHeader>
          <ul className="max-h-[50vh] divide-y overflow-y-auto rounded-md border">
            {students.filter((s) => s.class_id !== assignTo).map((s) => {
              const cur = classes.find((c) => c.id === s.class_id);
              return (
                <li key={s.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted">
                    <Checkbox checked={picked.includes(s.id)} onCheckedChange={(v) => setPicked(v ? [...picked, s.id] : picked.filter((x) => x !== s.id))} />
                    <span className="flex-1 text-sm font-medium">{s.full_name}</span>
                    <span className="text-xs text-muted-foreground">{cur?.label ?? "Unassigned"}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignTo(null)}>Cancel</Button>
            <Button onClick={assign}>Assign {picked.length || ""}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
