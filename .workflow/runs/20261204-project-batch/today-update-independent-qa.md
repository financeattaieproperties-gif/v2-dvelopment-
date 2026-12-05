# Today-only deployment packet: independent QA

**PASS for the narrow local packet.** Packaging-only review; no new runtime tests, product edits, hosted access or deployment performed.

Packet: `releases/ATTAIE-TODAYS-UPDATE-2026-12-05.zip`.

- Size: **672132 bytes**.
- SHA-256: `cdc8b332dc3b55475518b9a60604450aace5718a06d05b58317db0bfd005c55e`.
- Source candidate: `b9bef4bb22fb8997c58974d78be052cd81bcba7254da41901b309b99e9cc2e58`, previously reviewed separately.

## Independently checked

| Check | Result |
| --- | --- |
| Exact upload boundaries | Nine public entries: Admin index/new JavaScript and seven API PHP files. Six private entries: staff App/Completion, customer Bootstrap and the three schema runtime files. No extra entries. |
| Source/build byte identity | All 15 manifest entries match the previously reviewed generated candidate by size and raw SHA-256. |
| Preserved assets | All five omitted Admin CSS/font/logo hashes match the December 2 overlay manifest. The new HTML references the included JavaScript and preserved CSS. Bundle logo and CSS font references resolve to these preserved assets. |
| Exclusions | No configuration, path locators, SQL imports, account seed scripts, routing overrides, uploads or unrelated application bundles in either upload archive. The reviewed private schema catalog remains part of the feature; it contains reviewed defaults and no account seeds. |
| Archive integrity | Independently read every entry and compared its bytes/hash: public ZIP 9 entries, private ZIP 6 entries, outer ZIP 8 entries. No path traversal entries. |
| Checksums | Every entry in the packet's `SHA256SUMS.txt` matches its extracted file. Outer ZIP contents match the extracted packet. |
| Instructions | Two merge destinations are clear: existing public document root and existing private service root outside all web roots. Existing credentials/configuration/accounts/uploads are preserved. Automatic updates require a separate one-time exact-database opt-in. Batch saves require no SQL import. |

This packet assumes the earlier installation and its five preserved Admin assets/dependencies already exist. Their historical package hashes were verified; their hosted presence was not. Runtime acceptance inherits the earlier source candidate's QA. Hosting paths, grants, existing schema state and actual upload remain unverified.
