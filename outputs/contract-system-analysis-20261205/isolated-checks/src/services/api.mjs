/**
 * Attaie Properties - API Service Layer
 * Communicates via fetch with the cPanel-hosted PHP MySQL REST backend.
 *
 * All fetch requests are safely wrapped in try-catch blocks that validate JSON responses.
 * If the response starts with '<' (indicating an HTML error page from PHP):
 * 1. Logs the raw text to the console
 * 2. Triggers a user-friendly error notification
 * 3. Returns null instead of letting the application crash with a SyntaxError.
 */
export const PRODUCTION_APP_URL = 'https://contract.attaieproperties.com';
export const PRODUCTION_API_BASE_URL = `${PRODUCTION_APP_URL}/api`;
export const getApiBaseUrl = () => {
    if (typeof window !== 'undefined') {
        const custom = localStorage.getItem('attaie_api_base_url');
        if (custom && custom.trim()) {
            return custom.trim().replace(/\/+$/, '');
        }
    }
    const envUrl = import.meta.env?.VITE_API_BASE_URL;
    if (envUrl && envUrl.trim()) {
        return envUrl.trim().replace(/\/+$/, '');
    }
    // Production is served from the canonical cPanel domain.
    if (import.meta.env.PROD) {
        return PRODUCTION_API_BASE_URL;
    }
    return '/backend-php/api';
};
export const setCustomApiBaseUrl = (url) => {
    if (typeof window !== 'undefined') {
        if (url && url.trim()) {
            localStorage.setItem('attaie_api_base_url', url.trim().replace(/\/+$/, ''));
        }
        else {
            localStorage.removeItem('attaie_api_base_url');
        }
    }
};
const numberOrZero = (value) => {
    const number = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(number) ? number : 0;
};
const normalizeContractForUi = (contract) => ({
    ...contract,
    project: contract.project || {},
    property: contract.property
        ? {
            ...contract.property,
            areaSqm: numberOrZero(contract.property.areaSqm),
            pricePerSqm: numberOrZero(contract.property.pricePerSqm),
            totalPrice: numberOrZero(contract.property.totalPrice),
        }
        : {},
    sellers: Array.isArray(contract.sellers) ? contract.sellers : [],
    buyers: Array.isArray(contract.buyers) ? contract.buyers : [],
    buyer: contract.buyer || {},
    areaSqm: numberOrZero(contract.areaSqm),
    pricePerSqm: numberOrZero(contract.pricePerSqm),
    totalPrice: numberOrZero(contract.totalPrice),
    installments: Array.isArray(contract.installments)
        ? contract.installments.map((installment) => ({
            ...installment,
            percentage: numberOrZero(installment.percentage),
            scheduledAmount: numberOrZero(installment.scheduledAmount),
            paidAmount: numberOrZero(installment.paidAmount),
        }))
        : [],
    payments: Array.isArray(contract.payments)
        ? contract.payments.map((payment) => ({
            ...payment,
            amount: numberOrZero(payment.amount),
        }))
        : [],
    clauses: Array.isArray(contract.clauses) ? contract.clauses : [],
    documents: Array.isArray(contract.documents) ? contract.documents : [],
});
export const normalizePaymentForUi = (payment) => {
    const method = payment.paymentMethod ?? payment.payment_method ?? payment.method;
    const paymentMethod = method === 'cash' || method === 'bank_transfer' || method === 'cheque' || method === 'other'
        ? method
        : 'other';
    return {
        id: String(payment.id || ''),
        contractId: String(payment.contractId ?? payment.contract_id ?? ''),
        installmentId: String(payment.installmentId ?? payment.installment_id ?? '') || undefined,
        receiptNumber: String(payment.receiptNumber ?? payment.receipt_number ?? ''),
        amount: numberOrZero(payment.amount),
        paymentDate: String(payment.paymentDate ?? payment.payment_date ?? ''),
        paymentMethod,
        notes: typeof payment.notes === 'string' ? payment.notes : undefined,
        recordedBy: String(payment.recordedBy ?? payment.recorded_by ?? ''),
        createdAt: String(payment.createdAt ?? payment.created_at ?? ''),
    };
};
let customNotificationCallback = null;
export const setApiNotificationCallback = (cb) => {
    customNotificationCallback = cb;
};
/**
 * Triggers a user-friendly error notification across the application.
 * Dispatches a custom window event for App.tsx and mounts a visual floating toast
 * to ensure the user is always gracefully alerted without breaking UI flow.
 */
export const triggerUserFriendlyErrorNotification = (message, rawSnippet) => {
    if (customNotificationCallback) {
        try {
            customNotificationCallback(message, rawSnippet);
        }
        catch {
            // Ignore errors in callback
        }
    }
    if (typeof window !== 'undefined') {
        // 1. Dispatch custom event for App component
        window.dispatchEvent(new CustomEvent('attaie:api-error', {
            detail: { message, rawSnippet },
        }));
        // 2. Display self-contained floating toast notification in DOM
        try {
            const existingToast = document.getElementById('api-html-error-toast');
            if (existingToast) {
                existingToast.remove();
            }
            const toast = document.createElement('div');
            toast.id = 'api-html-error-toast';
            toast.setAttribute('role', 'alert');
            toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 999999;
        max-width: 440px;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #ef4444;
        border-radius: 14px;
        padding: 14px 18px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        font-size: 13px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.3);
        display: flex;
        align-items: flex-start;
        gap: 12px;
        direction: rtl;
        transition: all 0.3s ease;
      `;
            toast.innerHTML = `
        <div style="width: 10px; height: 10px; border-radius: 50%; background: #ef4444; margin-top: 5px; flex-shrink: 0; box-shadow: 0 0 8px #ef4444;"></div>
        <div style="flex: 1;">
          <div style="font-weight: 700; margin-bottom: 3px; color: #fca5a5; font-size: 13px;">پیام خطای سرور PHP</div>
          <div style="color: #cbd5e1; line-height: 1.45; font-size: 12px;">${message}</div>
        </div>
      `;
            document.body.appendChild(toast);
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(10px)';
                setTimeout(() => toast.remove(), 350);
            }, 5500);
        }
        catch {
            // Ignore if document not available
        }
    }
};
/**
 * Universal safe fetch wrapper that:
 * 1. Wraps fetch in a try-catch block
 * 2. Reads response text
 * 3. Detects if response starts with '<' (indicating an HTML error page from PHP)
 * 4. If starting with '<':
 *    - Logs the full raw text to the console
 *    - Triggers a user-friendly error notification
 *    - Returns null instead of letting the application crash with a SyntaxError
 * 5. Parses JSON safely in a try-catch
 *    - If JSON parse fails, logs the raw text, triggers notification, returns null
 * 6. Returns parsed data of type T
 */
export async function safeFetchJson(url, options, endpointName = 'API') {
    try {
        const res = await fetch(url, { ...options, credentials: 'include' });
        const rawText = await res.text();
        const trimmed = rawText.trim();
        // 1. Raw PHP source code detection (server does not execute PHP, e.g. static preview server)
        if (trimmed.startsWith('<?php') || trimmed.startsWith('<?')) {
            console.warn(`[Attaie API] Raw PHP source received from "${endpointName}" (${url}). Direct database API URL required; preview environment does not execute PHP scripts.\n`, rawText.slice(0, 300));
            return null;
        }
        // 2. HTML response detection: starts with '<' (HTML error page, PHP notice/warning, or Apache 404/500)
        if (trimmed.startsWith('<')) {
            console.warn(`[Attaie API] Response from "${endpointName}" (${url}) returned HTML instead of JSON (HTTP ${res.status}):\n`, rawText);
            const cleanSnippet = trimmed
                .replace(/<[^>]*>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 160);
            const notificationMsg = cleanSnippet
                ? `پیام خطای سرور PHP (${res.status}): ${cleanSnippet}`
                : `پاسخ دریافتی از سرور PHP صفحه HTML است (کد ${res.status}).`;
            // Trigger notification for state-mutating requests (POST, PUT, DELETE) so user is informed
            if (options?.method && options.method !== 'GET') {
                triggerUserFriendlyErrorNotification(notificationMsg, rawText.slice(0, 300));
            }
            // Return null instead of letting the application crash with a SyntaxError
            return null;
        }
        // Check for empty body
        if (!trimmed) {
            console.warn(`[Attaie API] Endpoint "${endpointName}" returned an empty response body (HTTP ${res.status}).`);
            return null;
        }
        // Parse JSON safely inside try-catch
        try {
            const parsed = JSON.parse(trimmed);
            if (!res.ok) {
                const message = parsed?.message || `API request failed with HTTP ${res.status}.`;
                if (options?.method && options.method !== 'GET') {
                    triggerUserFriendlyErrorNotification(message);
                }
                console.warn(`[Attaie API] "${endpointName}" failed with HTTP ${res.status}:`, message);
                return null;
            }
            return parsed;
        }
        catch (parseError) {
            console.warn(`[Attaie API] SyntaxError parsing JSON from "${endpointName}": ${parseError.message}.\nRaw text:\n`, rawText.slice(0, 300));
            if (options?.method && options.method !== 'GET') {
                triggerUserFriendlyErrorNotification(`داده‌های دریافتی از سرور PHP فرمت JSON معتبر ندارند (${parseError.message}).`);
            }
            return null;
        }
    }
    catch (networkError) {
        console.warn(`[Attaie API] Network error during fetch for "${endpointName}":`, networkError);
        if (options?.method && options.method !== 'GET') {
            triggerUserFriendlyErrorNotification(`عدم دسترسی به سرور PHP: ${networkError?.message || 'پاسخ دریافت نشد'}`);
        }
        return null;
    }
}
export const apiService = {
    async login(email, password) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/users.php?action=login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ email, password }),
        }, 'users.php [login]');
        return json?.status === 'success' && json.data ? json.data : null;
    },
    async getCurrentUser() {
        const json = await safeFetchJson(`${getApiBaseUrl()}/auth.php`, { headers: { Accept: 'application/json' } }, 'auth.php');
        return json?.status === 'success' && json.data ? json.data : null;
    },
    async logout() {
        const json = await safeFetchJson(`${getApiBaseUrl()}/auth.php`, { method: 'DELETE' }, 'auth.php [logout]');
        return json?.status === 'success';
    },
    // --- Auto-Setup Database Tables & Rows ---
    async autoSetupDatabase() {
        const baseUrl = getApiBaseUrl();
        try {
            const res = await fetch(`${baseUrl}/setup_database.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            });
            const rawText = await res.text();
            const trimmed = rawText.trim();
            if (trimmed.startsWith('<?php') || trimmed.startsWith('<?')) {
                return {
                    success: false,
                    message: 'سرور محلی کد خام PHP را برگرداند. برای ایجاد خودکار جداول، لطفاً آدرس سرور cPanel فعال خود را در تنظیمات وارد فرمایید.',
                };
            }
            if (trimmed.startsWith('<')) {
                const cleanSnippet = trimmed.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
                return {
                    success: false,
                    message: `پاسخ سرور PHP خطای وب‌سرور یا دسترسی بود (${res.status}): ${cleanSnippet || 'خطای سرور'}`,
                };
            }
            const json = JSON.parse(trimmed);
            return {
                success: json.status === 'success',
                message: json.message || 'عملیات ایجاد جداول انجام شد',
                database: json.database,
                tables: json.tables,
                raw: json,
            };
        }
        catch (err) {
            return {
                success: false,
                message: `خطا در فراخوانی سرویس راه‌اندازی دیتابیس: ${err?.message || 'پاسخی دریافت نشد'}`,
            };
        }
    },
    // --- Health Check / Connection Test ---
    async checkBackendConnection() {
        const baseUrl = getApiBaseUrl();
        try {
            const res = await fetch(`${baseUrl}/health.php`, {
                method: 'GET',
                headers: { Accept: 'application/json' },
            });
            const rawText = await res.text();
            const trimmed = rawText.trim();
            if (trimmed.startsWith('<?php') || trimmed.startsWith('<?')) {
                return {
                    success: false,
                    message: 'سرور محلی کد خام PHP را برگرداند. برای اتصال به دیتابیس MySQL، آدرس سرور cPanel خود را در کادر تنظیمات وارد کنید.',
                };
            }
            if (trimmed.startsWith('<')) {
                const cleanSnippet = trimmed.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
                return {
                    success: false,
                    message: `پاسخ سرور صفحه HTML است (${res.status}): ${cleanSnippet || 'خطای وب سرور'}`,
                };
            }
            const json = JSON.parse(trimmed);
            return {
                success: json.status === 'success',
                message: json.message || 'اتصال با دیتابیس MySQL برقرار است',
                data: json,
            };
        }
        catch (err) {
            return {
                success: false,
                message: `خطای اتصال به سرور PHP: ${err?.message || 'پاسخی دریافت نشد'}`,
            };
        }
    },
    // --- Users & Authentication ---
    async fetchUsers() {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/users.php`, { headers: { Accept: 'application/json' } }, 'users.php');
        if (!json)
            return null;
        const raw = json.data ?? json;
        return Array.isArray(raw) ? raw : null;
    },
    async saveUser(user) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/users.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(user),
        }, 'users.php [POST]');
        if (!json)
            return null;
        return json.status === 'success' || !!json.id;
    },
    // --- Contracts ---
    async fetchContracts() {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/contracts.php`, { headers: { Accept: 'application/json' } }, 'contracts.php');
        if (!json)
            return null;
        const raw = json.data ?? json;
        return Array.isArray(raw) ? raw.map(normalizeContractForUi) : null;
    },
    async fetchContractForVerification(identifier) {
        let normalizedIdentifier = identifier.trim();
        try {
            const scannedUrl = new URL(normalizedIdentifier);
            normalizedIdentifier =
                scannedUrl.searchParams.get('verify') ||
                    scannedUrl.searchParams.get('verifyId') ||
                    normalizedIdentifier;
        }
        catch {
            normalizedIdentifier = decodeURIComponent(normalizedIdentifier);
        }
        const json = await safeFetchJson(`${getApiBaseUrl()}/contracts.php?id=${encodeURIComponent(normalizedIdentifier)}`, { headers: { Accept: 'application/json' } }, 'contracts.php [verification]');
        if (!json)
            return null;
        const raw = json.data ?? json;
        return raw?.id ? normalizeContractForUi(raw) : null;
    },
    async saveContract(contract) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/contracts.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(contract),
        }, 'contracts.php [POST]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async updateContract(contract) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/contracts.php?id=${encodeURIComponent(contract.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(contract),
        }, 'contracts.php [PUT]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async uploadContractFile(file, fileName, category = 'general') {
        const baseUrl = getApiBaseUrl();
        const formData = new FormData();
        formData.append('file', file, fileName);
        formData.append('category', category);
        const json = await safeFetchJson(`${baseUrl}/upload.php`, { method: 'POST', body: formData }, 'upload.php [contract file]');
        if (!json)
            return null;
        return json.status === 'success' && json.url ? json.url : null;
    },
    async updateContractStatus(id, status, extra) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/contracts.php?id=${encodeURIComponent(id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ id, status, ...extra }),
        }, 'contracts.php [PUT]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async deleteContract(id) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/contracts.php?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json' },
        }, 'contracts.php [DELETE]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    // --- Payments ---
    async fetchPayments() {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/payments.php`, { headers: { Accept: 'application/json' } }, 'payments.php');
        if (!json)
            return null;
        const raw = json.data ?? json;
        if (!Array.isArray(raw))
            return null;
        return raw.map(normalizePaymentForUi);
    },
    async recordPayment(payment) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/payments.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payment),
        }, 'payments.php [POST]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    // --- Projects & Properties ---
    async fetchProjects() {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/projects.php`, { headers: { Accept: 'application/json' } }, 'projects.php');
        if (!json)
            return null;
        const raw = json.data ?? json;
        return Array.isArray(raw) ? raw : null;
    },
    async saveProject(project) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/projects.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(project),
        }, 'projects.php [POST]');
        if (!json)
            return null;
        return json.status === 'success' || !!json.id || !!json.message;
    },
    async saveProjectWithProperties(project, properties) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/projects.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ project, properties }),
        }, 'projects.php [POST batch]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async deleteProject(id) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/projects.php?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json' },
        }, 'projects.php [DELETE]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async fetchProperties() {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/properties.php`, { headers: { Accept: 'application/json' } }, 'properties.php');
        if (!json)
            return null;
        const raw = json.data ?? json;
        return Array.isArray(raw) ? raw : null;
    },
    async saveProperty(property) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/properties.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(property),
        }, 'properties.php [POST]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async updateProperty(property) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/properties.php?id=${encodeURIComponent(property.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(property),
        }, 'properties.php [PUT]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    async deleteProperty(id) {
        const baseUrl = getApiBaseUrl();
        const json = await safeFetchJson(`${baseUrl}/properties.php?id=${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Accept: 'application/json' },
        }, 'properties.php [DELETE]');
        if (!json)
            return null;
        return json.status === 'success';
    },
    // --- File Upload ---
    async uploadFile(file, category = 'general') {
        const baseUrl = getApiBaseUrl();
        const formData = new FormData();
        formData.append('photo', file);
        formData.append('category', category);
        const json = await safeFetchJson(`${baseUrl}/upload.php`, {
            method: 'POST',
            body: formData,
        }, 'upload.php');
        if (!json)
            return null;
        return json.status === 'success' || !!json.url ? json.url : null;
    },
};
