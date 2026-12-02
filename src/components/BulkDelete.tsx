import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { visibleSelection, toggleSelection, confirmsDeletion } from "@/lib/bulk-selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export function useBulkSelection(ids: string[]) {
  const [selected, setSelected] = useState<string[]>([]);
  const chosen = visibleSelection(selected, ids);
  return {
    selected: chosen,
    checked: (id: string) => chosen.includes(id),
    toggle: (id: string, checked: boolean) => setSelected((s) => toggleSelection(visibleSelection(s, ids), id, checked)),
    selectAll: (checked: boolean) => setSelected(checked ? [...ids] : []),
    clear: () => setSelected([]),
  };
}

type Props = {
  noun: string;
  ids: string[];
  selection: ReturnType<typeof useBulkSelection>;
  warning: string;
  onDelete: (ids: string[]) => Promise<void>;
};

export function BulkDelete({ noun, ids, selection, warning, onDelete }: Props) {
  const [pending, setPending] = useState<string[] | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const open = (targets: string[]) => { setPending([...new Set(targets)]); setTyped(""); setError(""); };
  const all = ids.length > 0 && selection.selected.length === ids.length;
  async function remove() {
    if (!pending || busy || !confirmsDeletion(typed, pending.length)) return;
    setBusy(true);
    try {
      await onDelete(pending);
      selection.clear();
      setPending(null);
    } catch (e) {
      setError((e as { message?: string }).message ?? "Could not delete. Please try again.");
    } finally { setBusy(false); }
  }
  return <>
    <div className="mb-4 flex flex-wrap items-center gap-3 border-y py-3">
      <label className="flex items-center gap-2 text-sm"><Checkbox aria-label={`Select all ${noun} shown`} disabled={!ids.length || busy} checked={all ? true : selection.selected.length ? "indeterminate" : false} onCheckedChange={(v) => selection.selectAll(v === true)} />Select all shown</label>
      <span className="text-sm text-muted-foreground">{selection.selected.length} selected</span>
      <Button variant="destructive" size="sm" disabled={!selection.selected.length || busy} onClick={() => open(selection.selected)}><Trash2 />Delete selected</Button>
      <Button variant="outline" size="sm" disabled={!ids.length || busy} onClick={() => open(ids)}><Trash2 />Delete all shown</Button>
      {!!selection.selected.length && <Button variant="ghost" size="icon" aria-label={`Clear ${noun} selection`} onClick={selection.clear}><X /></Button>}
    </div>
    <AlertDialog open={!!pending} onOpenChange={(v) => { if (!v && !busy) setPending(null); }}>
      <AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {pending?.length} {noun}?</AlertDialogTitle>
          <AlertDialogDescription>{warning} This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <label className="space-y-2 text-sm">Type {pending?.length} to confirm<Input aria-label="Deletion confirmation count" inputMode="numeric" value={typed} disabled={busy} onChange={(e) => setTyped(e.target.value)} /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => setPending(null)}>Cancel</Button>
          <Button variant="destructive" disabled={busy || !confirmsDeletion(typed, pending?.length ?? 0)} onClick={() => void remove()}><Trash2 />{busy ? "Deleting…" : "Confirm deletion"}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}