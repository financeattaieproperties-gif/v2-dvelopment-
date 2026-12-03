# Independent local QA report

Verdict: PASS for the six-fix local source scope. Reviewer: independent_fix_qa, a fresh context that did not implement the changes.

Candidate SHA-256: 073e8e54ea81df6c91deb8eab59c47d6064d5a2c217cce5c477cdc2dd858cefa

All 140 source/test/contract hashes matched current files. Current deployment reference: deployment/baselines/2026-12-02-review-fixes-r2; 94 saved inputs match and no SQL input is uncaptured. Source packaging audit passes.

| Acceptance | Independent evidence | Result |
| --- | --- | --- |
| Persisted task exchange and role/branch isolation | 84 real MariaDB assertions, 67 HTTP assertions, separate adversarial probes | Passed |
| Duplex and mixed-floor inventory | Database round-trip and existing sold inventory preservation across migration 120 | Passed |
| CEO-only Vault deletion | HTTP session roles, forged-role denial, CEO deletion and rollback | Passed |
| Vault size alignment | 31 pure policies; HTTP/MySQL upload of 20 MiB plus 1 byte; bounded base64 rejection | Passed locally |
| Existing project/unit lead identity | Actual React DOM submission with fictional transport | Passed |
| Async submission and retry | Deferred form reset, rejected progress/completion, no duplicate task on attachment retry | Passed |
| Packaging and baseline | Runtime-helper checks, source packaging audit, final reference | Passed |

The independent reviewer ran 24 focused Node tests and 3 Chrome component tests. Broader developer evidence is recorded separately in run-record.md.

## Defects found and repaired during QA

1. A transferred task participant could still receive former-branch attachment metadata in dashboard responses. Task lists, counts, DTOs and status writes now use current branch authorization.
2. Cached idempotency responses bypassed current authorization. Task mutations now authorize current role, participant, branch and attachment direction before cached response lookup. Valid retries after completion still succeed.

Independent replay probes confirmed authorized completed retries return 200; transferred task participants receive 404; revoked permissions and inactive branches receive 403. Inactive-branch file downloads are denied and task counts are zero. Assignment changes and CEO demotion are also covered.

## Limits

Browser checks use real components with fictional transport, not a hosted authenticated end-to-end system. Full responsive/RTL layouts, real Firebase sign-in, native wrappers, actual cPanel engine/request limits and a full 500 MiB transfer remain unverified. The 500 MiB policy boundary was tested without allocating that payload. All database mutations used guarded disposable loopback fixtures. This verdict does not authorize deployment.
