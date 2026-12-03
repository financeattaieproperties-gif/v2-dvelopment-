# V2 staff task exchange

The staff client and PHP service ship together with INTERNAL CRM migration 120-task-exchange-duplex.sql. Existing installations apply the additive migration once after 110 following schema inspection and backup. Fresh SQL includes 120. This contract does not authorize a hosted import.

## Authenticated routes

All routes use the existing staff session. Writes require an allowed Origin, CSRF token, and Idempotency-Key. Responses use the existing data envelope. A missing or inaccessible task returns 404. Authentication, branch activation and staff role rules remain enforced by the staff service.

| Route | Request | Response |
| --- | --- | --- |
| GET tasks/:id/enhancement | None | TaskEnhancement |
| POST tasks/:id/progress | progressPercent integer 0..100 and current task version | TaskEnhancement with incremented version |
| POST tasks/:id/attachments | dataUrl, fileName, direction, optional note (240 characters) | TaskEnhancement with current version |
| GET files/:privateFileId | Authenticated request | Authorized private file, no-store/nosniff |

TaskEnhancement contains progressPercent, optional progressUpdatedAt/progressUpdatedBy, version, and attachments. Each attachment has id, taskId, fileName, private url, direction, uploadedByName, uploadedByRole, uploadedAt and optional note. Dashboard task records include assignedById and enhancement. Clients never trust retired shared localStorage entries.

## Roles and transitions

- Task assignee and assigning user may read within the task branch. CEO can read globally; Manager can read within the Manager's active branch. Other staff and other-branch Managers cannot read/download the files.
- Only the assignee can change progress on todo/in_progress tasks. Stale task versions return 409. Confirmed completion stores 100 percent. A failed write does not change displayed persisted progress.
- An assignee sends submission files. An assigning user, CEO or same-branch Manager can send assignment/review files. The server validates direction against the authenticated actor. A self-assigned initial brief uses assignment. Cancelled tasks reject new files.
- Attachment requests are idempotent and transactional with their private file record. A retry using the same request key does not duplicate the file. Attachments do not increment task status/progress version. A task permits at most 100 files.
- Files are at most 8 MiB and use detected JPEG/PNG/WebP/PDF/ZIP MIME types. Non-image private downloads use attachment disposition. Browser clients resolve the private file route through the configured authenticated API base and cancel downloads on session end or leaving task details.

## Client failures

Production upload rejection remains an error. No local data URL is presented as a shared submission. Task creation followed by failed attachment retains the confirmed task ID for retry; it does not create another task. The UI captures the form before awaiting upload. Fictional preview state is isolated from production transport.

## Validation limits

Local tests cover database persistence, idempotency/concurrency, role/branch denials, request routes, private downloads and React form behavior. Real Firebase sign-in, hosted engine/configuration and device/native wrapper acceptance require separate testing. See .workflow/runs/20261202-review-fixes/run-record.md for candidate-specific evidence.
