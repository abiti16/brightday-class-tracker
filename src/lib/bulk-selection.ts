/** Never act on hidden rows or stale IDs after filters/data change. */
export function visibleSelection(selected: string[], visible: string[]): string[] {
  const chosen = new Set(selected);
  return [...new Set(visible)].filter((id) => chosen.has(id));
}

export function toggleSelection(selected: string[], id: string, checked: boolean): string[] {
  return checked ? [...new Set([...selected, id])] : selected.filter((x) => x !== id);
}

export function confirmsDeletion(value: string, count: number): boolean {
  return count > 0 && value.trim() === String(count);
}

export function assertAccountDeletionAllowed(callerIsSuperAdmin: boolean, callerId: string, ids: string[], protectedIds: string[]) {
  if (!callerIsSuperAdmin) throw new Error("Only the super admin can delete registered accounts.");
  if (!ids.length) throw new Error("Select at least one account.");
  if (ids.includes(callerId) || ids.some((id) => protectedIds.includes(id))) throw new Error("Your own account and super-admin accounts cannot be deleted.");
}