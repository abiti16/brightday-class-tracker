import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Trash2, Power } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { canManageProgramTypes, programTypeSchema } from "@/lib/program-types";
import { programTypesQuery, type ProgramType } from "@/lib/program-types-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";

export function ProgramTypeManagement() {
  const me = useMe();
  const { data: types } = useSuspenseQuery(programTypesQuery);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState<ProgramType | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!canManageProgramTypes(me?.role, me?.isSuperAdmin === true)) return null;
  const refresh = () => qc.invalidateQueries({ queryKey: ["program_types"] });
  async function add(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const parsed = programTypeSchema.safeParse({ name, description });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    setBusy(true); setError("");
    try {
      const { error: failure } = await supabase.from("program_types").insert(parsed.data).select("id").single();
      if (failure) { setError(failure.code === "23505" ? "That program type already exists, including inactive types." : failure.message); return; }
      await refresh(); setOpen(false); toast.success("Program type added");
    } catch { setError("Could not add the program type. Try again."); }
    finally { setBusy(false); }
  }
  async function changeActive(row: ProgramType) {
    if (busy) return;
    setBusy(true);
    try {
      const { error: failure } = await supabase.from("program_types").update({ active: !row.active }).eq("id", row.id).select("id").single();
      if (failure) throw failure;
      await refresh(); toast.success(row.active ? "Program type deactivated; existing schedules preserved" : "Program type activated");
    } catch (err) { toast.error((err as { message?: string }).message ?? "Could not update program type"); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!target || busy) return;
    setBusy(true); setError("");
    try {
      const { error: failure } = await supabase.from("program_types").delete().eq("id", target.id).select("id").single();
      if (failure) throw failure;
      await refresh(); setTarget(null); toast.success("Program type deleted");
    } catch (err) { setError((err as { message?: string }).message ?? "Could not delete program type"); }
    finally { setBusy(false); }
  }
  return <section className="mt-8 border-t pt-6" aria-label="Program Type Management">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Program Type Management</h2><Button onClick={() => { setName(""); setDescription(""); setError(""); setOpen(true); }}><Plus />Add Program Type</Button></div>
    <ul className="divide-y rounded-md border bg-card">{types.map((row) => <li key={row.id} className="flex flex-wrap items-center gap-3 p-4">
      <div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{row.name} <span className="text-xs font-normal text-muted-foreground">{row.active ? "Active" : "Inactive"}</span></h3>{row.description && <p className="mt-1 break-words text-sm text-muted-foreground">{row.description}</p>}</div>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => void changeActive(row)} aria-label={`${row.active ? "Deactivate" : "Activate"} ${row.name}`}><Power />{row.active ? "Deactivate" : "Activate"}</Button>
      <Button variant="ghost" size="icon" disabled={busy} aria-label={`Delete program type ${row.name}`} title="Delete program type" onClick={() => { setError(""); setTarget(row); }}><Trash2 className="text-destructive" /></Button>
    </li>)}</ul>{!types.length && <p className="py-4 text-sm text-muted-foreground">No program types yet.</p>}
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}><DialogContent><DialogHeader><DialogTitle>Add Program Type</DialogTitle></DialogHeader><form onSubmit={add} className="space-y-4">
      <div className="space-y-2"><Label htmlFor="program-type-name">Program Type Name</Label><Input id="program-type-name" required maxLength={50} value={name} disabled={busy} onChange={(e) => setName(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="program-type-description">Description (optional)</Label><Textarea id="program-type-description" maxLength={500} value={description} disabled={busy} onChange={(e) => setDescription(e.target.value)} /></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Add Program Type"}</Button></DialogFooter>
    </form></DialogContent></Dialog>
    <AlertDialog open={!!target} onOpenChange={(value) => { if (!value && !busy) setTarget(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete {target?.name}?</AlertDialogTitle><AlertDialogDescription>Permanent deletion cannot be undone. Types used by existing schedules cannot be deleted; deactivate them instead to preserve those schedules.</AlertDialogDescription></AlertDialogHeader>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<AlertDialogFooter><Button variant="outline" disabled={busy} onClick={() => setTarget(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={() => void remove()}>{busy ? "Deleting…" : "Delete Program Type"}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}