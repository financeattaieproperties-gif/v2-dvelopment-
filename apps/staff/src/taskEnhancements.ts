import type { ManagementTask, Role, TaskEnhancement, TaskFileDirection } from "../../../packages/staff-contracts/types";

export type { TaskAttachment, TaskEnhancement, TaskFileDirection } from "../../../packages/staff-contracts/types";

export const MAX_TASK_FILE_BYTES = 8 * 1024 * 1024;

/** Task details come from the authenticated service, never a shared browser store. */
export function getTaskEnhancement(task: Pick<ManagementTask, "status" | "enhancement">): TaskEnhancement {
  const value = task.enhancement;
  return {
    ...value,
    progressPercent: task.status === "completed" ? 100 : value?.progressPercent ?? 0,
    attachments: value?.attachments ?? [],
  };
}

/** Resolve whether a file upload is an initial assignment brief, employee submission, or CEO/Manager review file. */
export function resolveTaskFileDirection(
  _actorRole: Role,
  context: "assign" | "detail",
  isAssignee: boolean,
): TaskFileDirection {
  return context === "assign" ? "assignment" : isAssignee ? "submission" : "review";
}

export function readFileAsDataUrl(file: File): Promise<string> {
  if (file.size > MAX_TASK_FILE_BYTES) return Promise.reject(new Error("Task files must be 8 MB or smaller."));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

/** A rejected upload stays rejected: local data URLs are never treated as shared files. */
export async function uploadTaskFile(
  file: File,
  direction: TaskFileDirection,
  note: string,
  uploader: (body: { dataUrl: string; fileName: string; direction: TaskFileDirection; note?: string }) => Promise<TaskEnhancement>,
): Promise<TaskEnhancement> {
  return uploader({ dataUrl: await readFileAsDataUrl(file), fileName: file.name, direction, note: note.trim() || undefined });
}

/** Remove the retired unscoped cache; its contents cannot be trusted or migrated to another account. */
export function clearLegacyTaskEnhancements(): void {
  try { window.localStorage.removeItem("attaie_staff_task_enhancements_v1"); } catch { /* Storage may be disabled. */ }
}
