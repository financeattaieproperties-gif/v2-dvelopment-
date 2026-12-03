import type {
  ContractIssueInput,
  ContractAmendInput,
  ContractVerification,
  ProjectPreparationInput,
  CustomerReviewRequest,
  DashboardData,
  DirectMarketingSubmissionInput,
  EngineeringDeliverable,
  Feedback,
  FinanceDeposit,
  HrContract,
  InventoryProject,
  Lead,
  MarketingProductionEntry,
  Role,
  Session,
  StaffUser,
  SubmissionPost,
  TaskEnhancement,
  TaskFileDirection,
} from "../../../packages/staff-contracts/types";

import { clearLegacyTaskEnhancements } from "./taskEnhancements";

import { resolveStaffApiEndpoint } from "../../../packages/staff-contracts/role-preference.mjs";
import { signIn, resetPassword } from "./auth/firebase.mjs";

const envApiBaseUrl = import.meta.env.VITE_STAFF_API_BASE_URL || "";
let csrf = "";

export function staffVaultApiBase(): string {
  const runtimeBase = typeof window !== "undefined"
    ? (window as { __ATTAIE_STAFF_API_BASE_URL__?: string }).__ATTAIE_STAFF_API_BASE_URL__ || ""
    : "";
  const endpoint = resolveStaffApiEndpoint("session", envApiBaseUrl, runtimeBase);
  return endpoint.url.endsWith("/staff-api/v1/session")
    ? endpoint.url.replace(/\/staff-api\/v1\/session$/, "/api")
    : "/api";
}

export function staffVaultHeaders(method: string): Record<string, string> {
  return { "X-Attaie-Vault-Session": "staff", ...(method === "GET" ? {} : { "X-CSRF-Token": csrf }) };
}

async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
  key?: string,
): Promise<T> {
  const runtimeBaseUrl =
    typeof window !== "undefined"
      ? (window as { __ATTAIE_STAFF_API_BASE_URL__?: string })
          .__ATTAIE_STAFF_API_BASE_URL__ || ""
      : "";
  const endpoint = resolveStaffApiEndpoint(path, envApiBaseUrl, runtimeBaseUrl);
  let response: Response;
  try {
    response = await fetch(endpoint.url, {
      method,
      credentials: endpoint.credentials as RequestCredentials,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(method !== "GET"
          ? {
              "Content-Type": "application/json",
              "X-CSRF-Token": csrf,
              "Idempotency-Key": key || crypto.randomUUID(),
            }
          : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    const netErr = new Error(
      typeof navigator !== "undefined" && !navigator.onLine
        ? "You are offline. Reconnect to sync or save changes."
        : "Unable to reach the staff server. Check your internet connection.",
    ) as Error & { isNetworkError?: boolean };
    netErr.isNetworkError = true;
    throw netErr;
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || !("data" in payload)) {
    if (response.status === 401 && path !== "auth/login")
      window.dispatchEvent(new Event("staff-session-expired"));
    const httpErr = new Error(
      payload?.error?.message ||
        "The staff service could not confirm your request. Please try again.",
    ) as Error & { status?: number };
    httpErr.status = response.status;
    throw httpErr;
  }
  return payload.data as T;
}
export type CustomerReviewItem = {
  id: string; version: number; status: string;
  titleEn?: string; titleDa?: string; descriptionEn?: string; descriptionDa?: string;
  cityEn?: string; districtEn?: string; price?: string; currency?: string; photoIds?: string[];
  businessName?: string; businessAddress?: string; representativeName?: string; businessDetails?: string;
  tazkiraId?: string; portraitId?: string; licenceId?: string;
};

/** Separate from the fictional preview client: reviews always use the authenticated service. */
export const customerReviewApi = {
  queue: (kind: "listing" | "agency", offset = 0) => request<{ items: CustomerReviewItem[]; nextOffset: number | null }>(`customer-reviews/${kind}?limit=25&offset=${offset}`),
  decide: (kind: "listing" | "agency", item: CustomerReviewItem, decision: string, note: string) =>
    request<CustomerReviewItem>(`customer-reviews/${kind}/${item.id}`, "POST", { version: item.version, decision, note }),
  async evidence(id: string): Promise<void> {
    const runtimeBase = (window as { __ATTAIE_STAFF_API_BASE_URL__?: string }).__ATTAIE_STAFF_API_BASE_URL__ || "";
    const endpoint = resolveStaffApiEndpoint(`customer-review-evidence/${id}`, envApiBaseUrl, runtimeBase);
    const response = await fetch(endpoint.url, { credentials: endpoint.credentials as RequestCredentials, cache: "no-store" });
    if (!response.ok) throw new Error("Evidence download could not be authorized.");
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "customer-evidence";
    document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
};

export const api = {
  getActiveUser(): StaffUser | null {
    return null;
  },
  setActiveRole(_role: Role): StaffUser | null {
    return null;
  },
  async session() {
    clearLegacyTaskEnhancements();
    const data = await request<Omit<Session, "user"> & { user: StaffUser | null }>(
      "session",
    );
    csrf = data.csrfToken;
    return data;
  },
  async login(username: string, password: string) {
    clearLegacyTaskEnhancements();
    window.dispatchEvent(new Event("attaie-vault-session-ending"));
    const idToken = await signIn(import.meta.env.VITE_STAFF_FIREBASE_API_KEY || "", username, password);
    await this.session();
    const exchange = () => request<Session>("auth/login", "POST", { idToken });
    const data = await exchange().catch(async (error: Error & { status?: number }) => {
      if (error.status !== 503) throw error;
      await this.session();
      return exchange();
    });
    csrf = data.csrfToken;
    return data;
  },
  async loginWithGoogle(): Promise<Session> {
    throw new Error("Password authentication is enabled; Google sign-in is disabled.");
  },
  async logout() {
    clearLegacyTaskEnhancements();
    window.dispatchEvent(new Event("attaie-vault-session-ending"));
    return await request("auth/logout", "POST", {});
  },
  load: (view: string, q = "", page = 0, bucket = "all") =>
    request<DashboardData>(
      `dashboard?${new URLSearchParams({ view, q, page: String(page), bucket })}`,
    ),
  lead: (id: number) => request<Lead>(`leads/${id}`),
  draft: (body: unknown, key: string) =>
    request<Lead>("call-drafts", "POST", body, key),
  entry: (id: number, body: unknown, key: string) =>
    request<Lead & { duplicateConflict?: boolean }>(`leads/${id}/submit-entry`, "POST", body, key),
  feedback: (id: number, body: Feedback, key: string) =>
    request(`followups/${id}/feedback`, "POST", body, key),
  createTask: (body: unknown, key: string) =>
    request("tasks", "POST", body, key),
  taskStatus: (id: number, status: string, version: number, key?: string) =>
    request(`tasks/${id}`, "PATCH", { status, version }, key),
  taskEnhancement: (id: number) => request<TaskEnhancement>(`tasks/${id}/enhancement`),
  taskProgress: (id: number, progressPercent: number, version: number, key?: string) =>
    request<TaskEnhancement>(`tasks/${id}/progress`, "POST", { progressPercent, version }, key),
  taskAttachment: (id: number, body: { dataUrl: string; fileName: string; direction: TaskFileDirection; note?: string }, key?: string) =>
    request<TaskEnhancement>(`tasks/${id}/attachments`, "POST", body, key),
  async downloadTaskAttachment(urlPath: string, fileName: string, signal?: AbortSignal): Promise<void> {
    const id = /^\/staff-api\/v1\/files\/([a-f0-9]{32})$/.exec(urlPath)?.[1];
    if (!id) throw new Error("Invalid task file reference.");
    const runtimeBase = (window as { __ATTAIE_STAFF_API_BASE_URL__?: string }).__ATTAIE_STAFF_API_BASE_URL__ || "";
    const endpoint = resolveStaffApiEndpoint(`files/${encodeURIComponent(id)}`, envApiBaseUrl, runtimeBase);
    const response = await fetch(endpoint.url, { credentials: endpoint.credentials as RequestCredentials, cache: "no-store", signal });
    if (!response.ok) throw new Error("Could not download task file.");
    const blob = await response.blob();
    if (signal?.aborted) throw new DOMException("Task download cancelled.", "AbortError");
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = fileName;
    document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
  staff: () => request<Session["user"][]>("staff"),
  createDepartment: (body: { code: string; name: string }) =>
    request("departments", "POST", body),
  createStaff: (body: unknown, key: string) =>
    request("staff", "POST", body, key),
  saveProject: (projectInput: Partial<InventoryProject>) =>
    request<InventoryProject>("inventory/projects", "POST", projectInput),
  deleteProject: (projectId: number, body: { version: number; confirmationCode: string }, key: string) =>
    request<{ id: number; deleted: true }>(`inventory/projects/${projectId}`, "DELETE", body, key),
  resolveCustomerReview: (reviewId: number, decision: "approved_shared" | "rejected", version: number) =>
    request<CustomerReviewRequest>(`customers/review-requests/${reviewId}`, "POST", { decision, version }),
  upload: (dataUrl: string, fileName: string, purpose: string) =>
    request<{url: string; fileName: string}>("files", "POST", {dataUrl, fileName, purpose}),
  saveProjectPreparation: (projectId: number, body: ProjectPreparationInput) =>
    request<InventoryProject>(`inventory/projects/${projectId}/preparation`, "POST", body),
  verifyContract: (token: string) => request<ContractVerification>(`hr/contracts/verify?${new URLSearchParams({token})}`),
  issueContract: (payload: ContractIssueInput) => request<HrContract>("hr/contracts", "POST", payload),
  amendContract: (id: number, body: ContractAmendInput) => request<HrContract>(`hr/contracts/${id}/amend`, "POST", body),
  manageDeposit: (payload: {
    action: "draft" | "approve" | "return" | "reverse";
    contractId: number;
    installmentId: number;
    depositId?: number;
    version?: number;
    paymentDate?: string;
    amount?: number;
    paymentMethod?: "Cash" | "Bank Transfer" | "Cheque";
    receiptNumber?: string;
    notes?: string;
    reason?: string;
  }) => request<FinanceDeposit>("finance/deposits", "POST", payload),
  createMarketingEntry: (payload: {
    customerName: string;
    address: string;
    propertyType: "Villa" | "Block" | "Building" | "Apartment";
  }) => request<MarketingProductionEntry>("marketing/entries", "POST", payload),
  createDirectMarketingSubmission: (payload: DirectMarketingSubmissionInput, key?: string) =>
    request<MarketingProductionEntry>("marketing/direct-submissions", "POST", payload, key),
  advanceMarketing: (
    entryId: number,
    action:
      | "schedule_filming"
      | "complete_filming"
      | "schedule_editing"
      | "ready_for_post"
      | "mark_posted",
    payload: Record<string, unknown>,
  ) =>
    request<{ entry: MarketingProductionEntry; submission?: SubmissionPost }>(
      `marketing/entries/${entryId}`,
      "POST",
      { action, ...payload },
    ),
  uploadDeliverableVersion: (
    deliverableId: number,
    payload: { fileUrl: string; fileName: string; format: string; notes: string; version: number },
  ) =>
    request<EngineeringDeliverable>(
      `engineering/deliverables/${deliverableId}/versions`,
      "POST",
      payload,
    ),
  reviewDeliverable: (
    deliverableId: number,
    payload: {
      version: number;
      versionNumber: number;
      decision: "approved" | "revision_requested";
      comment: string;
    },
  ) =>
    request<EngineeringDeliverable>(
      `engineering/deliverables/${deliverableId}/review`,
      "POST",
      payload,
    ),
  updateProfilePhoto: (photoUrl: string) =>
    request<{ user: StaffUser }>("profile/photo", "POST", { photoUrl }),
  resetPassword: async (email: string) => {
    await resetPassword(import.meta.env.VITE_STAFF_FIREBASE_API_KEY || "", email);
  },
};
