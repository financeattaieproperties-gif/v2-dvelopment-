# Editor direct website submission

Editors can send a finished property post directly to the Website Admin publishing queue. The existing production workflow remains available. Direct submission skips filming and editing stages; Website Admin approval and publication remain separate actions.

## API

POST /staff-api/v1/marketing/direct-submissions uses the existing authenticated staff session, allowed Origin, CSRF token and Idempotency-Key. Only the Editor role with marketing.edit_and_post permission and an active V2 branch may submit.

Required request fields: customerName, address, propertyType (Villa, Block, Building or Apartment), serialNumber, propertyInfoNote, exactly five distinct private marketing photo references, and platform (Facebook, YouTube or Instagram). The platform is selected explicitly because the existing submissions schema requires it.

The response is a MarketingProductionEntry with stage posted. PHP creates the production record, audit event and durable submission outbox entry in one transaction. Existing outbox delivery copies the record/photos to the separate submissions database. Website Admin sees it with Submitted status; no website property is automatically published. If submissions storage is unavailable, the outbox retains pending work and retry remains idempotent. Current role, branch and ownership are rechecked before cached responses are returned.

## Project sales assignments

The Admin (CEO) may create valid inventory with no assigned sales agents and no team leader. Assignments remain editable later through Edit / assign sales team. Existing project/unit IDs, committed unit pricing and sold status remain protected. Chosen agents and leader must have the correct active role and project branch. Website Admin authentication remains separate from CEO inventory authority.

## Clean local runtime

Staff dashboards always use real service authentication. Bundled fictional users and records live only in isolated automated-test fixtures. Root development API routes proxy to PHP instead of returning fabricated login/data responses. Stale synthetic offline snapshots are removed using explicit reserved-domain/fixture identity markers; genuine cached work is preserved.

No schema migration is introduced by direct submission. Existing installations still need the previously documented migration 120 for task exchange and duplex inventory. Deploy the matching PHP and client bundle together. This document does not establish hosted deployment or hosted test-data cleanup.
