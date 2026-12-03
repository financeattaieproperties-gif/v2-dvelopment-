# Customer API v1

The customer API is served at `/customer-api/v1` on the V2 testing host. JSON responses use `{"data":…,"requestId":"…"}` or `{"error":{"code":"…","message":"…"},"requestId":"…"}`. Lists return `{items,nextOffset}` with optional `limit` (1–100, default 30) and `offset` (0–10,000). `nextOffset` is null when the next page would start beyond that limit or the list has ended. An absent resource ordinarily returns 404, including cross-account IDs. Dates are UTC ISO 8601. Opaque record IDs are 32 lowercase hexadecimal characters. Amounts use a decimal string and explicit currency.

Use Firebase Email/Password or Google sign-in in the clients. Firebase owns verification, credential recovery, token refresh and logout. Send the current Firebase ID token as `Authorization: Bearer <token>`. Customer PHP verifies the signature, audience, issuer, expiry and live account state. It derives all private access from the verified UID. Signup/profile and preferences are accessible to signed-in unverified users. Listing submission, owner terminal changes, uploads, agency submission and messaging require a verified email. Updating email belongs in Firebase and can affect verification without a MySQL profile write. Phone in the customer profile is a contact number, independent of Firebase verification.

Invalid or revoked credentials return HTTP 401 `AUTH_INVALID`. Temporary verification failures return HTTP 503 `AUTH_UNAVAILABLE`. Clients can keep their Firebase session and retry verification after a temporary failure.

The API requires HTTPS and returns HTTP 403 `HTTPS_REQUIRED` on plaintext requests. Local fixtures can set `allow_local_http` to `true` for PHP’s built-in server bound to `127.0.0.1` or `::1`.

| Method and path | Input and result |
| --- | --- |
| GET /catalog | Public customer-owned published listings. Optional `q`, `dealType` (`sale` or `rent`), `category`. Existing Attaie staff listings continue through the website catalog and existing CRM inquiry path. |
| GET /catalog/{id} | One published customer listing. |
| GET /catalog/media/{id} | Public image content only when the media is attached to a currently published listing. |
| GET /profile | Profile or 404 `PROFILE_REQUIRED` until registered. |
| PUT /profile | On signup supply `fullName`, optional `phone`, and `accountType` (`individual` or `company`). Later writes update name and contact phone, with account type fixed once chosen. |
| GET, PUT /preferences | Read or update `language` (`en`, `fa`) and `notificationsEnabled` (boolean). |
| GET, POST /listings | Page of owned listings or create a draft. POST accepts listing fields and requires `Idempotency-Key`. |
| GET, PATCH /listings/{id} | Owned listing or edit draft, changes-requested or rejected listing with supplied `version`. |
| POST /listings/{id}/submit | Body `{version}` and `Idempotency-Key`. Checks complete content, branch, eligibility and active allowance before entering `pending_review`. |
| PATCH, POST /listings/{id}/status | Body `{version,status}`. A published sale can be marked `sold`, a published rental `rented`. Published, pending and editable records may be `withdrawn`. |
| GET, PUT, PATCH /agency | Company-owned application or update draft with `version` (0 for first save). Returns null if absent. |
| POST /agency/submit | Body `{version}` and `Idempotency-Key`. Requires company details and all three evidence uploads to enter `submitted`. |
| POST /uploads | Multipart `purpose` and `file` plus `Idempotency-Key`. |
| GET /uploads/{id} | Authenticated owner download. |
| GET /favorites | Page of the caller’s currently published saved listings. |
| GET, PUT, DELETE /favorites/{id} | Read saved state, save, or remove a published customer listing. Returns `{listingId,saved}`. Removal is safe for a listing which is no longer public. |
| GET, POST /inquiries | Page of caller’s conversations as buyer or recipient. Create from `{listingId,senderName,senderPhone,message}` and `Idempotency-Key`. |
| POST /catalog/{id}/inquiries | Alternate inquiry creation with listing ID in the path. |
| GET /inquiries/{id} | Authorized conversation with messages (same paging controls). |
| POST /inquiries/{id}/replies | Body `{message}` and `Idempotency-Key`. Only the listing owner in the conversation can reply in this version. |
| GET /notifications | Caller’s in-app notification page. |
| PUT, POST /notifications/{id}/read | Mark caller’s notification read. |

The API also accepts the design’s `/me` aliases. `/me` maps to `/profile`, `/me/saved` maps to `/favorites`, and `/me/{preferences,listings,agency,uploads,inquiries,notifications}` maps to the corresponding route. `PATCH /me` and `PATCH /me/preferences` are equivalent to the PUT operations.

## Data contracts

- Profile includes `uid, fullName, phone, email, emailVerified, accountType, createdAt, updatedAt, policy`. Policy is `{free:true,individualActiveLimit: number|null,intakeConfigured: boolean}`. Contact numbers normalize to E.164. Afghan domestic mobile numbers are accepted. Optional phone can be cleared with an empty string.
- Listing fields are `titleEn, titleDa, descriptionEn, descriptionDa, cityEn, cityDa, districtEn, districtDa, category, dealType, price, currency, areaSqm, beds, baths, floor, photoIds`. Category is `villa`, `apartment`, `house`, `commercial` or `land`. Currency is `USD` or `AFN`. Optional translated text may be empty. Supply price and area as decimal strings and room/floor values as integers or null. Drafts permit missing fields. Review requires a title, description, city and district in at least one language each, category, deal type, positive price and area, currency and at least one uploaded photo. Maximum 12 photos. Flat listing response adds `id, status, imageUrls, createdAt, updatedAt, publishedAt`. Private owner/staff projection adds `photoIds, version, reviewNote`; published projection omits these and owner identity. Published images use the public media route, private images use the owner route.
- Agency fields are `businessName, registrationNo, businessAddress, representativeName, businessDetails, businessEmail, businessPhone, tazkiraId, portraitId, licenceId, registrationId`. Response adds `id, status, version, reviewNote, createdAt, updatedAt, history`. History entries include `version, status, note, createdAt`. Submission requires the company name, address, boss or representative, company background and the three distinct Tazkira, portrait and licence uploads. An independent registration upload, registration number and business contact are optional.
- Upload purposes are `listing_photo`, `agency_tazkira`, `agency_portrait`, `agency_licence` and `agency_registration`. JPEG and PNG are accepted for images, plus WebP for listing photos and PDF for Tazkira, licence and registration. Listings and portraits accept up to 5 MiB. Tazkira, licence and registration accept up to 8 MiB. The API inspects content and derives MIME. Returns `{id,purpose,mime,size,name,url,createdAt}`. Bytes live in the V2 MySQL store. Owners can download their own evidence as an attachment. Branch reviewers can download evidence attached to a submitted application in their scope.
- Inquiries include `id, listingId, listingTitle, direction, senderName, senderPhone, message, status, createdAt, updatedAt`. Direction is `received` or `sent`. Include `messages:{items,nextOffset}` on detail. Message records contain `id, direction, message, createdAt`, with direction `buyer` or `owner`. An inquiry shares its supplied contact phone with the listing owner. Agency application approval never confers staff privileges.
- Notifications include `id, kind, targetId, createdAt, readAt`. Kinds are `listing_review`, `agency_review`, `inquiry_received`, `inquiry_reply`. Disabling notifications suppresses new in-app notifications. Clients translate them using local strings and recheck access when opening their target.

Both account types are free. The configured Individual allowance counts `pending_review` and `published` listings. Unset allowance blocks Individual review submission. A Company must have an approved application before submitting a listing. Intake branch is required for submission. Customer company approvals and publication occur in the same customer store. Agency and listing rejections and change requests are distinct decisions. A stale `version` returns `VERSION_CONFLICT`. Repeating a successful idempotent operation with the same valid key and equivalent canonical request returns the stored result. Reusing the key for different input yields `IDEMPOTENCY_CONFLICT`. Keys are case-sensitive 8–100 ASCII characters from letters, digits, dot, hyphen, underscore or colon. Rate limits return HTTP 429.

## Trusted staff integration

Require `customer-service/src/Bootstrap.php` from outside the web root. Build the service with `Customer\Bootstrap::service($configFile)`. Following the existing authenticated staff session and CSRF checks, map the session’s actual staff UID, `ceo` or `manager` role, and branch ID into `new Customer\StaffActor($uid,$role,$branchId)`. A Manager can handle their own branch only. A CEO can handle all assigned branches. Never build the actor from request fields. The customer HTTP router exposes no moderation methods.

- `reviewQueue($actor, $kind, $limit, $offset)` gets pending `listing` or `agency` records. No review evidence bytes are included. Agency records carry their opaque evidence IDs.
- `review($actor, $kind, $id, ['version' => $version, 'decision' => $decision, 'note' => $note])` accepts `approve`, `reject` or `request_changes`. Note is mandatory for rejection and requested changes. Approval publishes a listing in the customer catalog in the same transaction. Approval of an agency changes its verification status only.
- `reviewEvidence($actor, $id)` returns media metadata and bytes after branch checks. Reviewers can access attachments on `pending_review` or `published` listings and `submitted` or `approved` agency applications. Customer corrections become available to reviewers after resubmission. The staff endpoint must send attachment, no-store, no-sniff and sandbox download headers.
- `Customer\ApiError` supplies public-safe `status`, `errorCode` and `getMessage()`. Unhandled failures should map to a generic 503.

## Database and local checks

- Import `customer-service/database/001-customer.sql` into the dedicated V2 customer database. The schema creates only customer-owned tables and adds no sample records. Use the database user and settings from a private copy of `customer-service/config.example.php`.
- The PHP runtime needs PDO MySQL, cURL, OpenSSL and Fileinfo. Set request size limits to allow an 8 MiB file plus multipart overhead. Use `max_allowed_packet` of at least 16 MiB and include the customer database in the private backup schedule because it stores evidence bytes.
- Run `php tests/customer/unit.php`. Run `php tests/customer/mariadb-fixture.php` with PDO MySQL and Fileinfo enabled against the disposable loopback MariaDB on port 3397. The fixture generates and removes its own randomly named `customer_fixture_…` database. It never accepts a remote fixture target.
- The API and its moderation queue have separate customer property IDs. The legacy marketing catalog and its existing CRM submissions keep their current IDs and inquiry path.
