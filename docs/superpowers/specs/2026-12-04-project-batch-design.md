# Batch properties in Website Admin projects

Approved by the owner in chat on 2026-12-04.

## Intent
Enter all properties belonging to a project within its project form, rather than saving each property separately.

## Approaches
An editable table integrates with the existing project workflow and supports reviewing every pending property. CSV/Excel import would add format and mapping decisions; the owner approved the editable table.

## Behavior
- New and existing project forms provide add, duplicate and remove controls for pending property rows.
- Rows include unit number, title, floor, beds, baths, area, price, currency and status. Existing image, gallery, plan, video and description controls remain available.
- One project save submits all pending rows. The server validates the entire batch and uses one transaction for the project and its new properties.
- A failed validation or database write leaves no partial batch and keeps entered values visible. Existing records are preserved.
- Existing single-unit editing and public API response shapes remain compatible.
- Reuse UI Variant 1, responsive overflow, accessible labels, visible focus and RTL behavior. Support English/Dari for new controls.

## Boundaries
Website Admin owns website projects/project_units. Do not mix these with internal CRM inv_projects/inv_apartments. No hosted operations, deployment, credential changes, test catalog seeds or unrelated Android edits. No SQL migration is needed for this feature. Batch limits and validation follow existing column sizes.

## Acceptance
1. Enter multiple rows and create a project with one request.
2. Append multiple properties to an existing project without replacing existing units.
3. Reject duplicate/invalid rows and retain form values.
4. A later failing insert rolls back both project creation/update and earlier inserts.
5. Auth/CSRF remain required. Existing single-project callers still work.
6. Build and browser checks cover desktop, narrow viewport and RTL.
