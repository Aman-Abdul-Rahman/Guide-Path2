# Guide Path — Firestore Security Specification

## 1. Data Invariants
1. **Identity & Privilege Isolation**: No user may assign themselves `role: "admin"` or `status: "active"` during account registration. Admin access requires `email_verified == true` matching the bootstrapped administrator account (`guidepathservice@gmail.com`) or a document in `/admins/{uid}`.
2. **PII Isolation**: User accounts (`/users/{uid}`), school contact profiles (`/institutions/{institutionId}`), and contact inquiries (`/inquiries/{inquiryId}`) contain PII and are strictly restricted to their owner and administrators. Public speaker directory records (`/providers/{providerId}`) contain zero email addresses, phone numbers, or street addresses.
3. **Referential Integrity on Session Creation**: A session request (`/sessions/{sessionId}`) can only be created for an existing, **approved** Class Provider document, and its `providerOwnerId` must exactly match that provider document's `ownerId`.
4. **Action-Based Updates & Terminal State Locking**: Every update enforces strict `affectedKeys().hasOnly(...)` action branches wrapped in `isValid[Entity](incoming())`. Completed or declined sessions cannot be altered by non-admin users.
5. **Temporal Integrity**: All `createdAt` fields must equal `request.time` on creation and remain immutable on update; all `updatedAt` fields must equal `request.time` on update.
6. **Public Site Media Isolation & Size Caps**: Uploaded landing page images live in dedicated `/siteMedia/{mediaId}` documents (only the 6 fixed slot IDs), allow single-doc public `get` with `list: false`, restrict writes/deletes to verified admins, and strictly enforce image data-URL prefixes plus byte/character size caps under 400 KB.


## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin**: `POST /users/{uid}` with `{ role: "admin", status: "active" }` -> `PERMISSION_DENIED`.
2. **Role Escalation Update**: `PATCH /users/{uid}` by owner changing `{ role: "admin" }` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: `PATCH /providers/{id}` adding `{ isVerified: true }` -> `PERMISSION_DENIED`.
4. **Email Spoofing**: Token with `email: "guidepathservice@gmail.com"` and `email_verified: false` reading `/inquiries` -> `PERMISSION_DENIED`.
5. **Self-Approved Speaker**: `POST /providers/{id}` with `{ approvalStatus: "approved", featured: true }` -> `PERMISSION_DENIED`.
6. **Orphaned Session**: `POST /sessions/{id}` referencing non-existent `providerId: "fake-999"` -> `PERMISSION_DENIED`.
7. **Mismatched Provider Owner**: `POST /sessions/{id}` setting `providerOwnerId` to attacker UID instead of provider's `ownerId` -> `PERMISSION_DENIED`.
8. **State Shortcutting**: `POST /sessions/{id}` setting `{ status: "scheduled" }` instead of `"pending_admin"` -> `PERMISSION_DENIED`.
9. **Terminal State Tampering**: Institution owner updating a `status: "completed"` session back to `"pending_admin"` -> `PERMISSION_DENIED`.
10. **PII Blanket Read**: Non-owner authenticated user calling `GET /institutions` or `GET /inquiries` -> `PERMISSION_DENIED`.
11. **Value Poisoning**: Provider updating `headline` with a 5000-character string or non-string type -> `PERMISSION_DENIED`.
12. **Forged Timestamp / ID Poisoning**: Creating a document with ID exceeding 128 chars or client-forged `createdAt` -> `PERMISSION_DENIED`.
