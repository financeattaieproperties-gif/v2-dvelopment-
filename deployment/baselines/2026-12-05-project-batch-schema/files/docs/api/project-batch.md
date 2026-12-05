# Website Admin project batch properties

Authenticated `POST` and `PUT /api/admin/projects.php` accept an optional `units` array containing up to 500 project property rows. Existing project fields, responses and calls without `units` remain supported. PUT requires an existing project ID. Existing single-property endpoints remain available.

Each row uses the existing project-unit fields: `unit_number`, `title`, `beds`, `baths`, `area`, `floor`, `price`, `currency`, `status`, `image_url`, `gallery_images`, `video_url`, `technical_plan_url` and `description`. The saved project determines every row's project ID. Client-provided row project IDs are not trusted.

The server validates all rows and duplicate unit numbers before insertion, verifies transactional tables, and saves the project and pending rows in one transaction. A late database error rolls back project changes and earlier unit inserts. Editing a project appends pending rows while preserving existing properties and IDs. Success retains `id` for creation or `updated` for editing and adds `unit_ids` when a batch is supplied. Validation errors return an error response; writes require the existing Website Admin session and CSRF token.

Website Admin offers editable pending rows with add, duplicate and remove controls. One save sends the project and pending rows together. Invalid or failed saves retain project fields and pending rows. Controls lock while saving to prevent parallel submissions. Existing committed properties use their existing controls.

No schema migration is required for batch entry. Deploy matching Website Admin assets, `api/admin/projects.php` and `api/project-batch.php`, retaining the existing bootstrap and helper dependencies. Preserve configuration, database records and uploaded files. Local fixture verification does not establish hosted authenticated acceptance.
