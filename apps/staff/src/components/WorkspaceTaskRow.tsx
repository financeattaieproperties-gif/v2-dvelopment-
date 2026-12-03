import { ArrowRight, CalendarClock, Circle, CircleCheck, CirclePause, ClipboardList, Flag, LoaderCircle, Paperclip, UserRound } from "lucide-react";
import type { ManagementTask } from "../../../../packages/staff-contracts/types";
import { taskState } from "../../../../packages/staff-contracts/workflow.mjs";
import { getTaskEnhancement, type TaskEnhancement } from "../taskEnhancements";

/** One task presentation for overview, personal and team queues in every staff role. */
export function WorkspaceTaskRow({ task, language, serverTime, assigneeName, compact = false, format, onOpen, enhancement }: {
  task: ManagementTask;
  language: "en" | "fa";
  serverTime?: string;
  assigneeName?: string;
  compact?: boolean;
  format: (value: string) => string;
  onOpen: () => void;
  enhancement?: TaskEnhancement;
}) {
  const currentEnhancement = enhancement ?? getTaskEnhancement(task);
  const progress = task.status === "completed" ? 100 : currentEnhancement.progressPercent;
  const fileCount = currentEnhancement.attachments.length;
  const fa = language === "fa";
  const state = taskState(task, serverTime);
  const stateLabels: Record<string, string> = fa
    ? { todo: "برای انجام", in_progress: "در حال انجام", completed: "تکمیل‌شده", cancelled: "لغوشده", overdue: "مهلت گذشته" }
    : { todo: "To do", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled", overdue: "Overdue" };
  const priorities = fa ? { low: "کم", normal: "عادی", high: "زیاد", urgent: "فوری" } : { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" };
  const StatusIcon = state === "completed" ? CircleCheck : state === "in_progress" ? LoaderCircle : state === "cancelled" ? CirclePause : state === "overdue" ? CalendarClock : Circle;
  const fileLabel = fa ? `${fileCount} فایل` : `${fileCount} ${fileCount === 1 ? "file" : "files"}`;
  return <button type="button" className={`workspace-task-row${compact ? " workspace-task-compact" : ""}`} onClick={onOpen}>
    <span className="workspace-symbol task-symbol"><ClipboardList size={21} strokeWidth={1.75} aria-hidden="true" /></span>
    <span className="workspace-task-content">
      <strong className="workspace-task-title">{task.title}</strong>
      <span className="workspace-task-meta">
        <span><CalendarClock size={15} aria-hidden="true" /><span>{fa ? "مهلت:" : "Due:"} <time dateTime={task.deadlineAt}>{format(task.deadlineAt)}</time></span></span>
        {assigneeName && <span><UserRound size={15} aria-hidden="true" /><span>{fa ? "مسئول:" : "Assigned to:"} {assigneeName}</span></span>}
        <span><UserRound size={15} aria-hidden="true" /><span>{fa ? "از طرف:" : "Assigned by:"} {task.assignedBy}</span></span>
        {!compact && task.projectName && <span>{task.projectName}</span>}
      </span>
      <span className="workspace-task-tags">
        <span className={`workspace-task-tag task-priority-${task.priority}`}><Flag size={14} aria-hidden="true" />{fa ? "اولویت:" : "Priority:"} {priorities[task.priority]}</span>
        <span className={`workspace-task-tag task-status-${state}`}><StatusIcon size={14} aria-hidden="true" />{stateLabels[state] || state}</span>
        <span className="workspace-task-tag" style={{ fontVariantNumeric: "tabular-nums", background: progress === 100 ? "#E8F7EE" : "#E6F2FA", color: progress === 100 ? "#14A850" : "#0072BC" }}>
          {fa ? `پیشرفت: ${progress}%` : `${progress}%`}
        </span>
        {fileCount > 0 && (
          <span className="workspace-task-tag" style={{ fontVariantNumeric: "tabular-nums" }}>
            <Paperclip size={13} aria-hidden="true" />
            {fileLabel}
          </span>
        )}
      </span>
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label={fa ? "درصد پیشرفت وظیفه" : "Task progress"}
        style={{
          display: "block",
          width: "100%",
          maxWidth: 260,
          height: 5,
          borderRadius: 999,
          background: "#E2E8F0",
          overflow: "hidden",
          marginTop: 6,
        }}
      >
        <span
          style={{
            display: "block",
            width: `${progress}%`,
            height: "100%",
            background: progress === 100 ? "#14A850" : "#0072BC",
            borderRadius: 999,
          }}
        />
      </span>
    </span>
    <ArrowRight className="directional-icon workspace-task-open" size={19} aria-hidden="true" />
  </button>;
}
