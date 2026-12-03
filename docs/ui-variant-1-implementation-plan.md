# UI Variant 1 — Complete Implementation Plan & Progress Tracker

## Shared panel polish — 1 December 2026

- [x] Supplied Attaie logo in the staff and Website Admin drawer, compact rail and mobile header; customer shell retains the supplied logo on every route.
- [x] Removed staff directory from all staff overview pages; department directories and user-management pages remain available separately.
- [x] Shared SVG status cues, lead-count cards, overview/personal/team task rows, review queue, page headings, tabs and department actions follow existing Variant 1 tokens and preserve English/Dari layouts.
- [x] Staff, Admin and customer type checks and production bundles passed. Staff bundles checked for callcenter, management, dashboard and sales.
- [x] Local browser layout checks: 96 staff role/tab combinations; all 13 CEO tabs at390px in English and Dari; 13 Website Admin modules;8 public customer screens in desktop English and320px Dari; customer tablet navigation at850px. Logos loaded and no page-level horizontal overflow in these checks.
- [x] Review fixture checks: request selection, required-note focus/validation, decision success/failure and next-page availability after clearing the current page. Fictional data only.

Evidence and limits: `.workflow/runs/20261201-ceo-annotations/run-record.md`. Native wrappers were not rebuilt, authenticated customer screens were not browser-tested, and no hosted deployment or real backend verification occurred. This entry does not extend historical release-readiness claims.

## Current architectural update — 29 November 2026

The owner-selected palette `#FFFFFF #F6F8FA #171A1F #545454 #298FCE #19A64F` supersedes historical colors below. Current evidence: `docs/verification/2026-11-28/README.md`. Historical checkmarks are not fresh release proof.

- [x] Public discovery, details and forms; existing project carousel/explorer preserved.
- [x] Admin web/Electron: all 25 routes, shared controls and private Vault bridge.
- [x] CEO and Management/HR: all allowed pages, review controls and mobile/RTL navigation.
- [x] Sales Leader, Sales and Call Center: every allowed page, mobile navigation and existing offline contracts.
- [x] Finance, Marketing/Editor/Videographer and Engineering/Architect/Graphic/3D: all role routes.
- [x] Customer web: 24 screens and mobile Dari fixture checks.
- [x] Customer Android: 24 routes in each language, settled device screenshots and blue primary actions.
- [x] Sales Android/iOS web assets and desktop web bundles rebuilt with preview disabled; Sales Android debug APK built.


> **Default Standard Notice:** **UI Variant 1 (Minimal Architectural Split-Rail — Logo Tri-Color Edition)** is the mandatory default UX/UI standard for all current and future Attaie Properties V2 dashboards across **Web**, **Android (`sales-android`)**, **iOS (`sales-ios`)**, and **PC Desktop (`admin-panel` Electron & `callcenter-desktop`)**.
>
> **Agent Rule:** Work **dashboard by dashboard**. After implementing and verifying (`tsc --noEmit` + build) each dashboard, mark its checkboxes `[x]` in this file with the date/notes.

---

## 1. Canonical Design System (Variant 1 Spec)

| Token / Element | Exact Value | Usage |
|---|---|---|
| **Logo Blue** | `#0072BC` (hover `#005E9B`, tint `#E6F2FA`) | Active rail/nav item, primary CTA buttons (`+ New Entry`, `Issue Contract`), primary chart series |
| **Logo Green** | `#14A850` (tint `#E8F7EE`) | Positive KPI delta pills, sparklines, secondary chart series, `Available` / `Closed` / `Approved` / `Sold` badges |
| **Logo Slate Gray** | `#818285` (tint `#F1F5F9`) | Muted labels, inactive icons, table headers, hairline borders (`#E2E8F0`), `Draft` / `Pending` / `Reserved` badges |
| **Canvas & Surface** | `#F8FAFC` canvas, `#FFFFFF` cards/drawers, `#FBFBFD` 64px rail, `#1E293B` ink | Crisp flat light SaaS UI (zero dark mode, zero neon, zero gradients) |
| **Typography & Motion** | `DM Sans` + `tabular-nums`, `lucide-react` 1.5px icons, `motion/react` `layout` spring (`bounce: 0.15, visualDuration: 0.25`) | Respect `prefers-reduced-motion`; **no** logo entrance animation on sign-in |

### Core Component Blueprint (Every Dashboard Must Match)
1. **Shell:** Collapsible two-tier Split-Rail (`64px` icon rail + `224px` contextual drawer) + top search header + breadcrumb bar.
2. **Overview:** 4 KPI cards with inline SVG sparklines + `#14A850`/`#818285` delta pills, dual-tone (`#0072BC` & `#14A850`) Area/Bar chart, and Channel/Status Donut chart.
3. **Data Tables:** Hairline table (`#E2E8F0` borders, `#818285` uppercase headers), filter pills, search input, tri-color status badges, and pagination.
4. **Split-View Workflows:** Queue list on the left + document/verification checklist & `#0072BC` primary action drawer on the right.

---

## 2. Phase 0 — Shared Foundation & Login (Completed)

- [x] **Updated Company Logo:** Extracted `Logo.png` from `Logo.rar` into `public/login-logo.png` and `public/logo.png` (`2026-11-20`).
- [x] **Removed Sign-In Logo Animation:** Removed `AttaieLogoEntrance` / `playingEntrance` from `apps/staff/src/main.tsx` (`2026-11-20`).
- [x] **Shared CSS Tokens:** Updated `shared/alabaster-dashboard.css` and `apps/staff/src/styles.css` root/rail/nav/mobile-tab tokens to `#0072BC`, `#14A850`, `#818285` (`2026-11-20`).
- [x] **Admin & Staff Login Pages:** Updated `admin-panel/src/pages/Login.tsx` and `apps/staff/src/main.tsx` (`Login`) to Variant 1 light card with updated `/login-logo.png` (`2026-11-20`).
- [x] **Admin Shell Layout:** Updated `admin-panel/src/components/Layout.tsx` split-rail active/muted tokens to `#0072BC` / `#E6F2FA` / `#818285` (`2026-11-20`).

---

## 3. Dashboard-by-Dashboard Implementation Checklist

### Dashboard 1: Admin CRM (`admin-panel/` — Web `/admin` & Electron PC)
- [x] **Overview (`Dashboard` / Analytics):** 4 KPI cards with inline sparklines + `#14A850` delta pills, dual-tone `#0072BC`/`#14A850` Area Chart, Channel Breakdown Donut Chart (`2026-11-20`, `admin-panel/src/pages/Overview.tsx`).
- [x] **Tables (`Properties`, `Projects`, `Leads`, `Visits`, `Submissions`, `Careers`):** Hairline table styling, filter pills, search bar, tri-color status badges, and pagination (`2026-11-20`, `admin-panel/src/components/variant1.tsx` + all 6 pages).
- [x] **Split-View / Forms (`PropertyForm`, `ProjectForm`, `Chat`):** Unified Variant 1 card borders, `#0072BC` primary CTAs, `#818285` muted labels (`2026-11-20`).
- [x] **Verification:** `npm run build:admin` + Electron PC (`cd admin-panel && npm run build`) pass (`2026-11-20`).

### Dashboard 2: Call Center (`/callcenter` & `callcenter-desktop` PC)
- [x] **Overview:** 4 KPI cards (`Drafts Needs Details`, `Active Leads`, `Handoffs to Sales`, `Duplicate Conflicts`) with sparklines + Hourly/Weekly Intake vs. Handoff Bar Chart (`2026-11-20`, `OverviewAnalyticsStrip.tsx` + `main.tsx`).
- [x] **Leads Table:** Hairline table with `Serial`, `Customer`, `Phone`, `Project`, `Stage (L/F/V)`, `SLA`, and `Complete Entry` action (`2026-11-20`, `callcenter-theme.css` + `styles.css`).
- [x] **Entry & Dedup Drawer:** Slide-over `EntryForm` with `#0072BC` CTA and amber duplicate-review alert banner (`2026-11-20`, `callcenter-theme.css` `--primary: #0072BC`).
- [x] **Verification:** `npm run build:staff` + `callcenter-desktop` check pass (`2026-11-20`).

### Dashboard 3: Sales Agent Web & Mobile (`apps/staff` `/sales`, `sales-android`, `sales-ios`)
- [x] **Web Overview & Mobile Overview Tab:** 4 KPI cards (`My Active`, `Due Today`, `Overtime`, `Closed Month`) with sparklines + 24h SLA Compliance Ring/Bar (`2026-11-20`, `OverviewAnalyticsStrip.tsx` + `main.tsx`).
- [x] **Leads & Follow-ups Views:** Hairline desktop table + `SalesMobileCards.tsx` with `#0072BC` Call button, `#14A850` WhatsApp/Closed pills, `#818285` metadata, and filter chips (`2026-11-20`, `SalesMobileCards.tsx` + `styles.css`).
- [x] **Feedback & Close Deal Modal:** 4-way selector (`Follow up`, `Visit`, `Deal Closed`, `Deal Lost`), Buyer Photo + Tazkira upload cards, and `#0072BC` Close Deal CTA (`2026-11-20`, `callcenter-theme.css` + `styles.css`).
- [x] **Android & iOS Sync:** Rebuild `sales-android` (`npm run build:sales-android`) and verify `sales-ios` web bundle sync (`2026-11-20`, `sales-android/www` synced for `sales-ios/capacitor.config.json`).

### Dashboard 4: Sales Leader (`/sales-leader`)
- [x] **KPI Row:** 4 KPI cards (`Team Active Leads`, `Visit-to-Close %`, `24h SLA Compliance %`, `Closed Volume`) with sparklines (`2026-11-20`, `main.tsx` + `OverviewAnalyticsStrip.tsx`).
- [x] **Charts:** Update `LeadConversionFunnelChart.tsx` (`#0072BC` → `#14A850`) and `AgentConversionChart.tsx` (`#818285` vs `#14A850`) to Variant 1 palette (`2026-11-20`).
- [x] **Team Table:** Hairline agent performance table with filter pills & pagination (`2026-11-20`, `callcenter-theme.css` + `styles.css`).
- [x] **Verification:** `npm run build:staff` passes (`2026-11-20`).

### Dashboard 5: Branch Management & HR Contracts (`/management`)
- [x] **Overview & Duplicate Reviews:** 4 KPI cards (`Pending Contracts`, `Units Deal Closed`, `Units Sold`, `Duplicate Reviews`) + Inventory Stacked Bar Chart (`2026-11-20`, `OverviewAnalyticsStrip.tsx` + `main.tsx`).
- [x] **HR Contracts Split-View (`HrContractsWorkspace.tsx`):** Left queue of `pending_contract` handoffs + Right verification drawer (Buyer Photo, Tazkira, Sellers, Company, Boundaries) with `#0072BC` **Issue Contract** CTA (`2026-11-20`).
- [x] **Verification:** `npm run build:staff` passes (`2026-11-20`).

### Dashboard 6: Finance (`/finance`)
- [x] **Overview (`FinanceWorkspace.tsx`):** 4 KPI cards (`Issued Contracts`, `Collected Deposits`, `Pending Approvals`, `Overdue`) with sparklines + Monthly Cashflow Area Chart (`#0072BC` / `#14A850`) (`2026-11-20`).
- [x] **Deposit Ledger Table:** Hairline table with `Record`, `Approve` (`#14A850`), and `Reverse` actions (`2026-11-20`, `FinanceWorkspace.tsx`).
- [x] **Verification:** `npm run build:staff` passes (`2026-11-20`).

### Dashboard 7: Marketing (`/marketing`)
- [x] **Overview & KPIs (`MarketingWorkspace.tsx`):** 4 KPI cards (`Submitted`, `Filming Scheduled`, `Editing Scheduled`, `Posted & Synced`) + Channel Donut (`2026-11-20`).
- [x] **Pipeline & 5-Photo Drawer:** Clean stage columns/table + Mark Posted drawer (`Facebook | YouTube | Instagram`, 5-photo grid, `#0072BC` sync CTA) (`2026-11-20`).
- [x] **Verification:** `npm run build:staff` passes (`2026-11-20`).

### Dashboard 8: Engineering (`/engineering`)
- [x] **Overview & KPIs (`EngineeringWorkspace.tsx`):** 4 KPI cards (`Assigned`, `Pending CEO Review`, `Approved`, `Revision Requested`) with sparklines (`2026-11-20`).
- [x] **Deliverables Table & Version Drawer:** Hairline table + right-side version history (`v1`, `v2`, `v3`) with `#14A850` Approve and `#818285`/`#BC3D46` Revision controls (`2026-11-20`).
- [x] **Verification:** `npm run build:staff` passes (`2026-11-20`).

### Dashboard 9: CEO (`/ceo`)
- [x] **Executive Overview:** Cross-branch 4 KPI cards + dual-tone Revenue/Pipeline Area Chart + `ProjectOccupancyChart.tsx` (`#14A850` Available, `#0072BC` Sold/Closed, `#818285` Reserved) (`2026-11-20`).
- [x] **Inventory & Assignments:** `ProjectInventoryWizard.tsx` + Engineering/Sales assignment tables styled in Variant 1 (`2026-11-20`).
- [x] **Verification:** `npm run build:staff` passes (`2026-11-20`).

---

## 4. Final Cross-Platform Release Verification

- [x] `npm run build:admin` (Web `/admin`) (`2026-11-20`).
- [x] `npm run build:staff` (Web `/callcenter`, `/sales`, `/sales-leader`, `/management`, `/finance`, `/marketing`, `/engineering`, `/ceo` + `sales-android`) (`2026-11-20`).
- [x] `cd admin-panel && npm run build` (Admin Electron PC) (`2026-11-20`).
- [x] `callcenter-desktop` & `sales-ios` wrapper verification (`2026-11-20`, `sales-ios/capacitor.config.json` `webDir` synced via `sales-android/www`; `callcenter-desktop/package.json` verified).
