import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Calendar, Check, CheckCheck, Download, Paperclip, Upload } from "lucide-react";
import type {
  Feedback,
  Followup,
  InventoryProject,
  Lead,
  ManagementTask,
  StaffUser,
} from "../../../../packages/staff-contracts/types";
import { canAssignTask, taskState, validateNewLeadEntry } from "../../../../packages/staff-contracts/workflow.mjs";
import {
  enqueueOfflineEntry,
  isNetworkOfflineError,
} from "../../../../packages/staff-contracts/offline-cache.mjs";
import { extractAgentEmail } from "../../../../shared/googleCalendarSyncService";
import {
  ROLE_LABELS,
  type Translate,
  client,
  initials,
  labels,
  localInputNow,
  panelSpec,
  toUtc,
} from "../staffConfig";
import { StaffPhotoUpload } from "./StaffPhotoUpload";
import type { PendingStaffCalendarSync } from "./GoogleWorkspaceIntegration";
import { Agents, Field, FormError, useSubmission } from "./StaffUiPrimitives";
import {
  getTaskEnhancement,
  resolveTaskFileDirection,
  uploadTaskFile,
  type TaskEnhancement,
  type TaskFileDirection,
} from "../taskEnhancements";

export function EntryForm({
  t,
  item,
  users,
  projects,
  self,
  done,
  onQueueOffline,
  onRequestCalendarSync,
}: {
  t: Translate;
  item?: Lead;
  users: StaffUser[];
  projects: InventoryProject[];
  self: StaffUser;
  done: () => Promise<void>;
  onQueueOffline?: () => void;
  onRequestCalendarSync?: (pending: PendingStaffCalendarSync) => void;
}) {
  const draft = useRef<Lead | undefined>(item);
  const draftKey = useRef(crypto.randomUUID());
  const [inquiryType, setInquiryType] = useState<"general" | "project">(
    item?.projectId ? "project" : "general",
  );
  const [validationError, setValidationError] = useState("");
  const [syncCalendar, setSyncCalendar] = useState(true);
  const pendingCalendarRef = useRef<PendingStaffCalendarSync | null>(null);
  const pendingOfflineEntryRef = useRef<{
    draft: {
      phone: FormDataEntryValue | null;
      callAt: string;
      source: FormDataEntryValue | null;
      projectId?: number;
    };
    entry: Record<string, unknown>;
  } | null>(null);
  const { busy, error, submit } = useSubmission(
    async () => {
      const pending = pendingCalendarRef.current;
      pendingCalendarRef.current = null;
      await done();
      if (pending && onRequestCalendarSync) {
        onRequestCalendarSync(pending);
      }
    },
    (_err, key) => {
      if (!pendingOfflineEntryRef.current) return false;
      enqueueOfflineEntry(panelSpec.panelId, self.id, {
        kind: "lead_entry",
        idempotencyKey: key,
        payload: {
          existingLeadId: draft.current?.id,
          existingLeadVersion: draft.current?.version,
          draft: pendingOfflineEntryRef.current.draft,
          entry: pendingOfflineEntryRef.current.entry,
          draftKey: draftKey.current,
          entryKey: key,
        },
      });
      pendingCalendarRef.current = null;
      onQueueOffline?.();
      return true;
    },
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setValidationError("");
        const f = new FormData(e.currentTarget);
        let validated: ReturnType<typeof validateNewLeadEntry>;
        try {
          validated = validateNewLeadEntry({
            customerName: f.get("customerName"),
            phone: draft.current ? draft.current.phone : f.get("phone"),
            inquiryType: String(f.get("inquiryType") || inquiryType),
            projectId: item?.projectId ?? f.get("projectId"),
            requirements: f.get("requirements"),
          });
        } catch (err) {
          setValidationError(err instanceof Error ? t(err.message) : t("Invalid lead details."));
          return;
        }
        const body = {
          customerName: validated.customerName,
          requirements: validated.requirements,
          nextScheduledAt: toUtc(f.get("nextScheduledAt")),
          nextAssigneeId: Number(f.get("nextAssigneeId")),
          projectId: validated.projectId,
          ...(item?.property
            ? { property: item.property }
            : validated.projectId
              ? { property: { kind: "project" as const, id: validated.projectId } }
              : {}),
        };
        pendingOfflineEntryRef.current = {
          draft: {
            phone: validated.phone,
            callAt: draft.current ? draft.current.callAt : toUtc(f.get("callAt")),
            source: f.get("source") || "manual",
            projectId: body.projectId,
          },
          entry: body,
        };
        if (syncCalendar && onRequestCalendarSync) {
          const allUsers = [self, ...users.filter((u) => u.id !== self.id)];
          const assignedAgent = allUsers.find((u) => u.id === body.nextAssigneeId) || self;
          const proj = projects.find((p) => p.id === body.projectId);
          pendingCalendarRef.current = {
            scheduleType: "followup",
            customerName: body.customerName,
            customerPhone: validated.phone,
            propertyOrProject: proj ? `${proj.code} — ${proj.name}` : undefined,
            serial: item?.serial,
            scheduledAtIso: body.nextScheduledAt,
            notes: body.requirements,
            assignedAgentName: assignedAgent.name,
            assignedAgentEmail: extractAgentEmail(assignedAgent),
          };
        } else {
          pendingCalendarRef.current = null;
        }
        void submit(body, async (key) => {
          if (!draft.current)
            draft.current = await client.draft(
              {
                phone: validated.phone,
                callAt: toUtc(f.get("callAt")),
                source: f.get("source") || "manual",
                projectId: body.projectId,
              },
              draftKey.current,
            );
          return client.entry(
            draft.current.id,
            { ...body, version: draft.current.version },
            key,
          );
        });
      }}
    >
      <p className="form-description">
        {t("This entry creates a customer and schedules the next follow-up.")}
      </p>
      {item && <p className="serial form-serial">{item.serial}</p>}
      {item?.projectId && <input type="hidden" name="projectId" value={item.projectId} />}
      <div className="form-grid">
        <Field label={t("Customer name")}>
          <input
            name="customerName"
            required
            maxLength={160}
            autoComplete="name"
          />
        </Field>
        <Field label={t("Phone")}>
          <input
            name="phone"
            required
            defaultValue={item?.phone}
            readOnly={!!draft.current}
            placeholder="07…"
            dir="ltr"
            inputMode="tel"
          />
        </Field>
      </div>
      {!item && (
        <div className="form-grid">
          <Field label={t("Inquiry type")}>
            <select
              name="inquiryType"
              value={inquiryType}
              onChange={(e) =>
                setInquiryType(
                  e.currentTarget.value === "project" ? "project" : "general",
                )
              }
            >
              <option value="general">{t("General inquiry")}</option>
              <option value="project">{t("Project-related inquiry")}</option>
            </select>
          </Field>
          {inquiryType === "project" ? (
            <Field label={t("Pre-Sale Project")}>
              <select name="projectId" required defaultValue="">
                <option value="">{t("Select a project")}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field label={`${t("Call date and time")} · Kabul`}>
              <input
                type="datetime-local"
                name="callAt"
                required
                defaultValue={localInputNow()}
                readOnly={!!draft.current}
              />
            </Field>
          )}
        </div>
      )}
      {!item && inquiryType === "project" && (
        <Field label={`${t("Call date and time")} · Kabul`}>
          <input
            type="datetime-local"
            name="callAt"
            required
            defaultValue={localInputNow()}
            readOnly={!!draft.current}
          />
        </Field>
      )}
      {self.role === "sales" && (
        <Field label={t("Lead Source")}>
          <select name="source" defaultValue="walk_in">
            <option value="walk_in">Walk-in</option>
            <option value="direct_call">Direct Call</option>
            <option value="company_referral">Company Referral</option>
            <option value="callcenter">Call Center Handoff</option>
            <option value="social_media">Social Media</option>
          </select>
        </Field>
      )}
      <Field label={t("Requirements")}>
        <textarea
          name="requirements"
          required
          rows={4}
          maxLength={4000}
          placeholder={t(
            "Describe the property, budget, location, and customer’s priorities.",
          )}
        />
      </Field>
      <div className="form-grid">
        <Field label={`${t("Next follow-up")} · Kabul`}>
          <input
            type="datetime-local"
            name="nextScheduledAt"
            required
            defaultValue={localInputNow()}
            min={localInputNow()}
          />
        </Field>
        <Agents users={users} self={self} t={t} />
      </div>
      <p className="form-note">
        <AlertCircle size={14} />
        {t(
          "Call time is entered manually; this is not a verified provider event.",
        )}
      </p>
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 13,
          color: "var(--ap-muted)",
          marginBottom: 10,
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={syncCalendar}
          onChange={(e) => setSyncCalendar(e.target.checked)}
        />
        <Calendar size={14} />
        <span>{t("Sync scheduled follow-up to assigned agent's Google Calendar")}</span>
      </label>
      <FormError message={validationError || error} />
      <button className="button full" disabled={busy}>
        {busy ? t("Saving…") : t("Save entry")}
        <ArrowRight size={16} />
      </button>
    </form>
  );
}

export function FeedbackForm({
  t,
  task,
  users,
  projects,
  self,
  done,
  onQueueOffline,
  format,
  onRequestCalendarSync,
}: {
  t: Translate;
  task: Followup;
  users: StaffUser[];
  projects: InventoryProject[];
  self: StaffUser;
  done: () => Promise<void>;
  onQueueOffline?: () => void;
  format: (s: string) => string;
  onRequestCalendarSync?: (pending: PendingStaffCalendarSync) => void;
}) {
  const [outcome, setOutcome] = useState<
    "followup" | "visit" | "closed" | "lost"
  >("followup");
  const [selectedProjId, setSelectedProjId] = useState<number>(
    projects[0]?.id || 1,
  );
  const [buyerPhotoUrl, setBuyerPhotoUrl] = useState<string>("");
  const [tazkiraPhotoUrl, setTazkiraPhotoUrl] = useState<string>("");
  const [syncCalendar, setSyncCalendar] = useState(true);
  const pendingCalendarRef = useRef<PendingStaffCalendarSync | null>(null);
  const pendingFeedbackBodyRef = useRef<Feedback | null>(null);
  const selectedProj =
    projects.find((p) => p.id === selectedProjId) || projects[0];
  const { busy, error, submit } = useSubmission(
    async () => {
      const pending = pendingCalendarRef.current;
      pendingCalendarRef.current = null;
      await done();
      if (pending && onRequestCalendarSync) {
        onRequestCalendarSync(pending);
      }
    },
    (_err, key) => {
      if (!pendingFeedbackBodyRef.current) return false;
      enqueueOfflineEntry(panelSpec.panelId, self.id, {
        kind: "followup_feedback",
        idempotencyKey: key,
        payload: {
          taskId: task.id,
          body: pendingFeedbackBodyRef.current,
        },
      });
      pendingCalendarRef.current = null;
      onQueueOffline?.();
      return true;
    },
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body: Feedback = {
          outcome,
          version: task.version,
          ...(outcome === "lost"
            ? { reason: String(f.get("notes")) }
            : outcome === "closed"
              ? {
                  amount: String(f.get("amount")),
                  currency: String(f.get("currency")) as "AFN" | "USD",
                  projectId: Number(f.get("projectId")),
                  apartmentId: Number(f.get("apartmentId")),
                  buyerPhotoUrl: String(f.get("buyerPhotoUrl")),
                  tazkiraPhotoUrl: String(f.get("tazkiraPhotoUrl")),
                }
              : {
                  notes: String(f.get("notes")),
                  nextScheduledAt: toUtc(f.get("nextScheduledAt")),
                  nextAssigneeId: Number(f.get("nextAssigneeId")),
                }),
        };
        pendingFeedbackBodyRef.current = body;
        if (
          (outcome === "followup" || outcome === "visit") &&
          syncCalendar &&
          onRequestCalendarSync
        ) {
          const allUsers = [self, ...users.filter((u) => u.id !== self.id)];
          const assignedAgent =
            allUsers.find((u) => u.id === Number(f.get("nextAssigneeId"))) || self;
          pendingCalendarRef.current = {
            scheduleType: outcome === "visit" ? "visit" : "followup",
            customerName: task.customerName,
            serial: task.serial,
            scheduledAtIso: toUtc(f.get("nextScheduledAt")),
            notes: String(f.get("notes") || ""),
            assignedAgentName: assignedAgent.name,
            assignedAgentEmail: extractAgentEmail(assignedAgent),
          };
        } else {
          pendingCalendarRef.current = null;
        }
        void submit(body, (key) => client.feedback(task.id, body, key));
      }}
    >
      <div className="form-customer">
        <span className="avatar">{initials(task.customerName)}</span>
        <div>
          <strong>{task.customerName}</strong>
          <small className="serial">{task.serial}</small>
        </div>
        <span className="badge normal">{format(task.scheduledAt)}</span>
      </div>
      <Field label={t("Outcome")}>
        <select
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as typeof outcome)}
        >
          <option value="followup">{t("Follow up")}</option>
          <option value="visit">{t("Visit")}</option>
          {self.role === "sales" && (
            <option value="closed">{t("Deal closed")}</option>
          )}
          <option value="lost">{t("Deal lost")}</option>
        </select>
      </Field>

      {outcome === "closed" ? (
        <div className="form-grid">
          <Field label={t("Select Pre-Sale Project")}>
            <select
              name="projectId"
              value={selectedProjId}
              onChange={(e) => setSelectedProjId(Number(e.target.value))}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Select Apartment Unit")}>
            <select name="apartmentId">
              {(selectedProj?.apartments || []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.unitNumber} ({a.areaSqm} m² • ${a.totalPrice.toLocaleString()})
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("Agreed Total Amount")}>
            <input
              name="amount"
              type="number"
              step="0.01"
              defaultValue={selectedProj?.apartments[0]?.totalPrice || 120000}
              required
            />
          </Field>
          <Field label={t("Currency")}>
            <select name="currency" defaultValue="USD">
              <option value="USD">USD</option>
              <option value="AFN">AFN</option>
            </select>
          </Field>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <StaffPhotoUpload
              label={t("Buyer 3×4 Portrait Photo")}
              value={buyerPhotoUrl}
              purpose="buyer_portrait"
              lang={document.documentElement.lang === "fa" ? "fa" : "en"}
              onUpload={client.upload}
              onChange={(url) => setBuyerPhotoUrl(url)}
            />
            <input
              name="buyerPhotoUrl"
              type="text"
              value={buyerPhotoUrl}
              onChange={(e) => setBuyerPhotoUrl(e.target.value)}
              placeholder="/staff-api/v1/files/..."
              required
              style={{ fontSize: 12 }}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <StaffPhotoUpload
              label={t("Buyer Tazkira Photo")}
              value={tazkiraPhotoUrl}
              purpose="buyer_tazkira"
              lang={document.documentElement.lang === "fa" ? "fa" : "en"}
              onUpload={client.upload}
              onChange={(url) => setTazkiraPhotoUrl(url)}
            />
            <input
              name="tazkiraPhotoUrl"
              type="text"
              value={tazkiraPhotoUrl}
              onChange={(e) => setTazkiraPhotoUrl(e.target.value)}
              placeholder="/staff-api/v1/files/..."
              required
              style={{ fontSize: 12 }}
            />
          </div>
        </div>
      ) : (
        <>
          <Field label={t(outcome === "lost" ? "Reason for loss" : "Feedback")}>
            <textarea name="notes" required rows={4} maxLength={4000} />
          </Field>
          {outcome !== "lost" && (
            <div className="form-grid">
              <Field label={`${t("Next follow-up")} · Kabul`}>
                <input
                  type="datetime-local"
                  name="nextScheduledAt"
                  min={localInputNow()}
                  required
                />
              </Field>
              <Agents users={users} self={self} t={t} />
            </div>
          )}
        </>
      )}

      <p className="form-note">
        {t(
          outcome === "lost"
            ? "This lead will be completed. No next follow-up is required."
            : outcome === "closed"
              ? "Generates Deal Closed serial (SA01PRC-Project-Apt-DDMMYY) and sends handoff to HR Contracts."
              : "Feedback is due within 24 hours of the scheduled time.",
        )}
      </p>
      {(outcome === "followup" || outcome === "visit") && (
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 13,
            color: "var(--ap-muted)",
            marginBottom: 10,
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={syncCalendar}
            onChange={(e) => setSyncCalendar(e.target.checked)}
          />
          <Calendar size={14} />
          <span>
            {outcome === "visit"
              ? t("Sync property visit to assigned agent's Google Calendar")
              : t("Sync next follow-up to assigned agent's Google Calendar")}
          </span>
        </label>
      )}
      <FormError message={error} />
      <button className="button full" disabled={busy}>
        {busy ? t("Saving…") : t("Submit feedback")}
        <Check size={17} />
      </button>
    </form>
  );
}

export function AssignForm({
  t,
  users,
  projects,
  self,
  done,
  onQueueOffline,
}: {
  t: Translate;
  users: StaffUser[];
  projects: InventoryProject[];
  self: StaffUser;
  done: () => Promise<void>;
  onQueueOffline?: () => void;
}) {
  const pendingTaskBodyRef = useRef<Record<string, unknown> | null>(null);
  const createdTaskRef = useRef<{ id: number } | null>(null);
  const attachmentKey = useRef(crypto.randomUUID());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { busy, error, submit } = useSubmission(done, (_err, key) => {
    if (!pendingTaskBodyRef.current || selectedFile || createdTaskRef.current) return false;
    enqueueOfflineEntry(panelSpec.panelId, self.id, {
      kind: "task_create",
      idempotencyKey: key,
      payload: { body: pendingTaskBodyRef.current },
    });
    onQueueOffline?.();
    return true;
  });
  const assignableUsers = users.filter((u) => canAssignTask(self, u));
  const targetOptions = assignableUsers.length > 0 ? assignableUsers : users;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body = {
          title: String(f.get("title")),
          instructions: String(f.get("instructions")),
          priority: String(f.get("priority")),
          assigneeId: Number(f.get("assigneeId")),
          projectId: f.get("projectId") ? Number(f.get("projectId")) : undefined,
          deadlineAt: toUtc(f.get("deadlineAt")),
        };
        if (!createdTaskRef.current) pendingTaskBodyRef.current = body;
        void submit(pendingTaskBodyRef.current, async (key) => {
          if (!createdTaskRef.current) {
            const created = await client.createTask(body, key) as { id?: number };
            if (!created?.id) throw new Error(t("The server did not confirm task creation."));
            createdTaskRef.current = { id: created.id };
          }
          if (selectedFile) {
            await uploadTaskFile(selectedFile, "assignment", "", attachment =>
              client.taskAttachment(createdTaskRef.current!.id, attachment, attachmentKey.current),
            );
          }
          return createdTaskRef.current;
        });
      }}
    >
      <fieldset disabled={busy || !!createdTaskRef.current} style={{ border: 0, padding: 0, margin: 0 }}>
      <Field label={t("Task title")}>
        <input name="title" required maxLength={200} />
      </Field>
      <Field label={t("Instructions")}>
        <textarea name="instructions" rows={4} required maxLength={4000} />
      </Field>
      <div className="form-grid">
        <Field label={t("Assign to")}>
          <select name="assigneeId" required>
            <option value="">{t("Select an agent")}</option>
            {targetOptions.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({ROLE_LABELS[u.role] || u.role})
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Priority")}>
          <select name="priority" defaultValue="normal">
            {["low", "normal", "high", "urgent"].map((p) => (
              <option value={p} key={p}>
                {t(labels[p])}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="form-grid">
        <Field label={`${t("Deadline")} · Kabul`}>
          <input
            type="datetime-local"
            name="deadlineAt"
            required
            min={localInputNow()}
          />
        </Field>
        <Field label={t("Linked Pre-Sale Project (Optional)")}>
          <select name="projectId" defaultValue="">
            <option value="">General Office Task</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      </fieldset>
      <Field label={t("Attach file for assignee (Optional)")}>
        <input
          type="file"
          name="attachment"
          disabled={busy}
          onChange={(e) => { setSelectedFile(e.currentTarget.files?.[0] || null); attachmentKey.current = crypto.randomUUID(); }}
          accept="image/jpeg,image/png,image/webp,application/pdf,application/zip"
        />
        {selectedFile && (
          <p className="form-note" style={{ marginTop: 4 }}>
            <Paperclip size={13} aria-hidden="true" /> {selectedFile.name}
          </p>
        )}
      </Field>
      <p className="form-note">
        {t(
          "This task has an explicit deadline, without a 24-hour grace period.",
        )}
      </p>
      {createdTaskRef.current && error && <p className="form-note" role="status">{t("Task created. Retry to attach the selected file.")}</p>}
      <FormError message={error} />
      <button className="button full" disabled={busy}>
        {busy ? t("Saving…") : createdTaskRef.current ? t("Retry attachment") : t("Assign task")}
        <ArrowRight size={16} />
      </button>
    </form>
  );
}

export function TaskDetail({
  t,
  task,
  self,
  done,
  onQueueOffline,
  format,
}: {
  t: Translate;
  task: ManagementTask;
  self: StaffUser;
  done: () => Promise<void>;
  onQueueOffline?: () => void;
  format: (s: string) => string;
}) {
  const pendingStatusRef = useRef<string | null>(null);
  const taskVersion = useRef(task.version);
  const attachmentKey = useRef(crypto.randomUUID());
  const mounted = useRef(true);
  const scope = useRef(0);
  const downloadControllers = useRef(new Set<AbortController>());
  const { busy, error, submit } = useSubmission(done, (_err, key) => {
    if (!pendingStatusRef.current) return false;
    enqueueOfflineEntry(panelSpec.panelId, self.id, {
      kind: "task_status",
      idempotencyKey: key,
      payload: { taskId: task.id, status: pendingStatusRef.current, version: taskVersion.current },
    });
    onQueueOffline?.();
    return true;
  });
  const own = task.assigneeId === self.id;
  const active = !["completed", "cancelled"].includes(task.status);
  const canExchangeFiles = own || self.role === "ceo" || self.role === "manager" || task.assignedById === self.id;
  const [enhancement, setEnhancement] = useState<TaskEnhancement>(() => getTaskEnhancement(task));
  const [progressInput, setProgressInput] = useState(() => getTaskEnhancement(task).progressPercent);
  const [taskFile, setTaskFile] = useState<File | null>(null);
  const [fileNote, setFileNote] = useState("");
  const [localError, setLocalError] = useState("");
  const [localNotice, setLocalNotice] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [loadingEnhancement, setLoadingEnhancement] = useState(true);
  const requestBusy = busy || uploadingFile || savingProgress || loadingEnhancement;

  const acceptEnhancement = (next: TaskEnhancement) => {
    if (next.version !== undefined) taskVersion.current = next.version;
    setEnhancement(next);
    setProgressInput(task.status === "completed" ? 100 : next.progressPercent);
  };
  useEffect(() => {
    mounted.current = true;
    scope.current++;
    let current = true;
    const endSession = () => {
      mounted.current = false;
      scope.current++;
      for (const controller of downloadControllers.current) controller.abort();
      downloadControllers.current.clear();
    };
    window.addEventListener("attaie-vault-session-ending", endSession);
    window.addEventListener("staff-session-expired", endSession);
    taskVersion.current = task.version;
    setEnhancement(getTaskEnhancement(task));
    setProgressInput(getTaskEnhancement(task).progressPercent);
    setLoadingEnhancement(true);
    setSavingProgress(false); setUploadingFile(false);
    setTaskFile(null); setFileNote(""); setLocalNotice("");
    attachmentKey.current = crypto.randomUUID();
    setLocalError("");
    void client.taskEnhancement(task.id).then(next => {
      if (current && mounted.current) acceptEnhancement(next);
    }).catch(err => {
      if (current && mounted.current) setLocalError(err instanceof Error ? err.message : t("Could not load task details."));
    }).finally(() => { if (current) setLoadingEnhancement(false); });
    return () => {
      current = false;
      endSession();
      window.removeEventListener("attaie-vault-session-ending", endSession);
      window.removeEventListener("staff-session-expired", endSession);
    };
  }, [task.id, task.version, self.id]);

  const displayProgress = task.status === "completed" ? 100 : enhancement.progressPercent;
  const directionLabels: Record<TaskFileDirection, string> = {
    assignment: t("Assignment file"), submission: t("Submitted for review"), review: t("From CEO / Manager"),
  };
  const uploadDirection = resolveTaskFileDirection(self.role, "detail", own);
  const uploadButtonLabel = uploadDirection === "review" ? t("Send file to assignee") : t("Submit file for review");
  const handleSaveProgress = async () => {
    if (requestBusy) return;
    const revision = scope.current;
    setSavingProgress(true); setLocalError(""); setLocalNotice("");
    try {
      const next = await client.taskProgress(task.id, progressInput, taskVersion.current);
      if (!mounted.current || scope.current !== revision) return;
      acceptEnhancement(next);
      setLocalNotice(t("Task progress updated."));
    } catch (err) {
      if (mounted.current && scope.current === revision) setLocalError(err instanceof Error ? err.message : t("Could not save task progress."));
    } finally { if (mounted.current && scope.current === revision) setSavingProgress(false); }
  };
  const handleUploadTaskFile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (requestBusy) return;
    if (!taskFile) { setLocalError(t("Select a file to attach.")); return; }
    const revision = scope.current;
    setUploadingFile(true); setLocalError(""); setLocalNotice("");
    try {
      const next = await uploadTaskFile(taskFile, uploadDirection, fileNote, attachment =>
        client.taskAttachment(task.id, attachment, attachmentKey.current),
      );
      if (!mounted.current || scope.current !== revision) return;
      acceptEnhancement(next);
      setTaskFile(null); setFileNote(""); form.reset();
      attachmentKey.current = crypto.randomUUID();
      setLocalNotice(t("File attached to task."));
    } catch (err) {
      if (mounted.current && scope.current === revision) setLocalError(err instanceof Error ? err.message : t("Could not attach file."));
    } finally { if (mounted.current && scope.current === revision) setUploadingFile(false); }
  };
  const downloadFile = async (url: string, fileName: string) => {
    const revision = scope.current;
    const controller = new AbortController();
    downloadControllers.current.add(controller);
    setLocalError("");
    try { await client.downloadTaskAttachment(url, fileName, controller.signal); }
    catch (err) {
      if (mounted.current && scope.current === revision && !controller.signal.aborted) setLocalError(err instanceof Error ? err.message : t("Could not download task file."));
    } finally { downloadControllers.current.delete(controller); }
  };

  return (
    <div className="detail">
      <h3>{task.title}</h3>
      <p className="preserve-lines">{task.instructions}</p>
      <dl>
        {task.assigneeName && (
          <div>
            <dt>{t("Assigned to")}</dt>
            <dd>{task.assigneeName}</dd>
          </div>
        )}
        <div>
          <dt>{t("Assigned by")}</dt>
          <dd>{task.assignedBy}</dd>
        </div>
        <div>
          <dt>{t("Priority")}</dt>
          <dd>{t(labels[task.priority])}</dd>
        </div>
        <div>
          <dt>{t("Deadline")}</dt>
          <dd>{format(task.deadlineAt)}</dd>
        </div>
        <div>
          <dt>{t("Status")}</dt>
          <dd>{t(labels[taskState(task)])}</dd>
        </div>
        <div>
          <dt>{t("Progress")}</dt>
          <dd style={{ fontVariantNumeric: "tabular-nums" }}>
            {displayProgress}%
            {enhancement.progressUpdatedBy
              ? ` · ${enhancement.progressUpdatedBy}`
              : ""}
          </dd>
        </div>
      </dl>

      <div
        style={{
          background: "#F8FAFC",
          border: "1px solid #E2E8F0",
          borderRadius: 10,
          padding: 12,
          marginTop: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span>{t("Task progress")}</span>
          <span
            style={{
              fontVariantNumeric: "tabular-nums",
              color: displayProgress === 100 ? "#14A850" : "#0072BC",
            }}
          >
            {displayProgress}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displayProgress}
          aria-label={t("Task progress")}
          style={{
            width: "100%",
            height: 8,
            borderRadius: 999,
            background: "#E2E8F0",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${displayProgress}%`,
              height: "100%",
              background: displayProgress === 100 ? "#14A850" : "#0072BC",
              borderRadius: 999,
            }}
          />
        </div>

        {own && active && (
          <div style={{ marginTop: 12 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <input
                type="range"
                disabled={requestBusy}
                min={0}
                max={100}
                step={5}
                value={progressInput}
                aria-label={t("Progress percentage")}
                onChange={(e) => setProgressInput(Number(e.currentTarget.value))}
                style={{ flex: "1 1 160px" }}
              />
              <span
                style={{
                  minWidth: 42,
                  textAlign: "end",
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {progressInput}%
              </span>
              <button
                type="button"
                className="button secondary"
                onClick={() => void handleSaveProgress()}
                disabled={requestBusy}
              >
                {t("Save progress")}
              </button>
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  className="button secondary"
                  style={{ padding: "4px 10px", fontSize: 12 }}
                  disabled={requestBusy}
                  onClick={() => setProgressInput(pct)}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: 10,
          padding: 12,
          marginTop: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Paperclip size={15} aria-hidden="true" />
            {t("Task files")}
          </span>
          <span style={{ fontVariantNumeric: "tabular-nums", color: "#818285" }}>
            {enhancement.attachments.length}
          </span>
        </div>

        {enhancement.attachments.length === 0 ? (
          <p className="form-note" style={{ margin: 0 }}>
            {t("No files attached to this task yet.")}
          </p>
        ) : (
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {enhancement.attachments.map((att) => (
              <li
                key={att.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  flexWrap: "wrap",
                }}
              >
                <div style={{ minWidth: 0, flex: "1 1 180px" }}>
                  <div style={{ fontWeight: 600, fontSize: 13, wordBreak: "break-word" }}>
                    {att.fileName}
                  </div>
                  <div style={{ fontSize: 12, color: "#818285" }}>
                    {directionLabels[att.direction]} · {att.uploadedByName}
                    {att.note ? ` — ${att.note}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void downloadFile(att.url, att.fileName)}
                  className="button secondary"
                  style={{ padding: "5px 10px", fontSize: 12 }}
                >
                  <Download size={14} aria-hidden="true" />
                  {t("Open")}
                </button>
              </li>
            ))}
          </ul>
        )}

        {canExchangeFiles && (
          <form onSubmit={handleUploadTaskFile} style={{ marginTop: 12 }}>
            <Field
              label={
                uploadDirection === "review"
                  ? t("Attach file for user")
                  : t("Submit file for CEO / Manager review")
              }
            >
              <input
                type="file"
                name="taskAttachment"
                disabled={requestBusy}
                onChange={(e) => { setTaskFile(e.currentTarget.files?.[0] || null); attachmentKey.current = crypto.randomUUID(); }}
                accept="image/jpeg,image/png,image/webp,application/pdf,application/zip"
              />
            </Field>
            <Field label={t("File note (Optional)")}>
              <input
                type="text"
                value={fileNote}
                maxLength={240}
                placeholder={t("Optional note for this file")}
                disabled={requestBusy}
                onChange={(e) => { setFileNote(e.currentTarget.value); attachmentKey.current = crypto.randomUUID(); }}
              />
            </Field>
            <button
              type="submit"
              className="button secondary"
              disabled={requestBusy}
            >
              <Upload size={15} aria-hidden="true" />
              {uploadingFile ? t("Uploading…") : uploadButtonLabel}
            </button>
          </form>
        )}
      </div>

      <p className="form-note">
        {t(
          "This task has an explicit deadline, without a 24-hour grace period.",
        )}
      </p>
      {localNotice && (
        <p className="form-note" role="status" aria-live="polite" style={{ color: "#14A850", fontWeight: 600 }}>
          {localNotice}
        </p>
      )}
      <FormError message={localError || error} />
      {own && active && (
        <div className="form-grid">
          {task.status === "todo" && (
            <button
              className="button secondary"
              disabled={requestBusy}
              onClick={() => {
                setLocalNotice(""); setLocalError("");
                pendingStatusRef.current = "in_progress";
                void submit({ status: "in_progress" }, (key) =>
                  client.taskStatus(task.id, "in_progress", taskVersion.current, key),
                );
              }}
            >
              {t("Start task")}
            </button>
          )}
          <button
            className="button"
            disabled={requestBusy}
            onClick={() => {
              setLocalNotice(""); setLocalError("");
              pendingStatusRef.current = "completed";
              void submit({ status: "completed" }, (key) =>
                client.taskStatus(task.id, "completed", taskVersion.current, key),
              );
            }}
          >
            <CheckCheck size={16} />
            {t("Mark complete")}
          </button>
        </div>
      )}
    </div>
  );
}

export function LeadDetail({
  t,
  id,
  fallbackLead,
  format,
}: {
  t: Translate;
  id: number;
  fallbackLead?: Lead;
  format: (s: string) => string;
}) {
  const [lead, setLead] = useState<Lead | null>(fallbackLead || null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    if (
      typeof navigator !== "undefined" &&
      navigator.onLine === false &&
      fallbackLead
    ) {
      setLead(fallbackLead);
      setError("");
      return;
    }
    client
      .lead(id)
      .then((l) => {
        if (active) {
          setLead(l);
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          if (fallbackLead && isNetworkOfflineError(e)) {
            setLead(fallbackLead);
            setError("");
          } else {
            setError(e.message);
          }
        }
      });
    return () => {
      active = false;
    };
  }, [id, fallbackLead]);
  return (
    <div className="detail">
      <FormError message={error} />
      {!lead && !error ? (
        <p>{t("Loading your workspace…")}</p>
      ) : (
        lead && (
          <>
            <div className="form-customer">
              <span className="avatar">
                {initials(lead.customerName || "New inquiry")}
              </span>
              <div>
                <h3>{lead.customerName || t("New inquiry")}</h3>
                <small className="serial">{lead.serial}</small>
              </div>
            </div>
            <p dir="ltr">{lead.phone}</p>
            <h4>{t("Requirements")}</h4>
            <p className="preserve-lines">{lead.requirements}</p>
            {lead.deal && (
              <>
                <h4>{t("Deal closed")}</h4>
                <dl>
                  {lead.deal.dealSerial && (
                    <div>
                      <dt>Deal Serial</dt>
                      <dd>{lead.deal.dealSerial}</dd>
                    </div>
                  )}
                  <div>
                    <dt>{t("Deal amount")}</dt>
                    <dd>
                      {lead.deal.currency} {lead.deal.amount}
                    </dd>
                  </div>
                  <div>
                    <dt>{t("Sales agent")}</dt>
                    <dd>{lead.deal.salesAgent}</dd>
                  </div>
                  <div>
                    <dt>{t("Completed")}</dt>
                    <dd>{format(lead.deal.closedAt)}</dd>
                  </div>
                </dl>
              </>
            )}
            <h4>{t("Activity history")}</h4>
            <div className="timeline">
              {lead.activities?.map((a) => (
                <div key={a.id}>
                  <span className="timeline-dot" />
                  <strong>{a.actorName}</strong>
                  <small>
                    {format(a.at)} · {t(a.type.replaceAll("_", " "))}
                  </small>
                  <p className="preserve-lines">{a.notes}</p>
                </div>
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
}
