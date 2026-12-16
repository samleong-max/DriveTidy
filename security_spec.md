# DriveTidy Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Owner-Only Profile & PII Isolation (`/users/{userId}`)**
   - Only an authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true` can create, update, read, or delete their own profile document.
   - Blanket signed-in reads (`allow read: if isSignedIn()`) and unauthenticated access are strictly forbidden because profiles contain PII (`email`, `displayName`).
   - `ownerId`, `email`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.

2. **Master Gate & Subcollection Ownership (`/users/{userId}/activityRecords/{recordId}`)**
   - An `ActivityRecord` cannot exist without a valid parent `/users/{userId}` document owned by `request.auth.uid`.
   - Every read (`get`, `list`) and write (`create`, `update`, `delete`) enforces `userId == request.auth.uid` and `resource.data.ownerId == request.auth.uid`.
   - `recordId` and `userId` must satisfy `isValidId()` (`^[a-zA-Z0-9_\-]+$`, length 1–128) on single-document operations.

3. **Schema & Boundary Integrity**
   - Exact key allowlisting (`hasAll` + `hasOnly` on `create`, `affectedKeys().hasOnly(...)` on `update`) prevents shadow/ghost fields.
   - Every string field has explicit `.size()` bounds and regex checks where specified in `firebase-blueprint.json`.
   - Array field `originalParentIds` is bounded to `<= 10` elements with first-element type/size validation.

4. **Terminal State Locking (`undone`)**
   - `ActivityRecord.undone` must be `false` upon creation and can only transition `false -> true` once.
   - Once `undone == true`, all subsequent updates to that record are rejected.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target Collection | Attack Vector | Malicious Payload / Operation | Expected Result |
|---|-------------------|---------------|-------------------------------|-----------------|
| 1 | `users/{uid}` | Unauthenticated Read | `get` without `auth` | `PERMISSION_DENIED` |
| 2 | `users/{otherUid}` | Cross-User PII Read | User A reads User B's `/users/{uid}` | `PERMISSION_DENIED` |
| 3 | `users/{uid}` | Unverified Email Write | `create` with `email_verified: false` | `PERMISSION_DENIED` |
| 4 | `users/{uid}` | Ghost / Shadow Field | `create` with extra field `isAdmin: true` | `PERMISSION_DENIED` |
| 5 | `users/{uid}` | Spoofed Client Timestamp | `create` with `createdAt` != `request.time` | `PERMISSION_DENIED` |
| 6 | `users/{uid}` | Immortal Field Tampering | `update` modifying `ownerId` or `email` | `PERMISSION_DENIED` |
| 7 | `users/{uid}/activityRecords/{id}` | Orphaned Subcollection Write | `create` when `/users/{uid}` does not exist | `PERMISSION_DENIED` |
| 8 | `users/{uid}/activityRecords/{id}` | Identity Spoofing | `create` with `ownerId: "other-uid"` | `PERMISSION_DENIED` |
| 9 | `users/{uid}/activityRecords/{badId}` | ID Poisoning | `create` with `recordId` length > 128 or invalid chars | `PERMISSION_DENIED` |
| 10 | `users/{uid}/activityRecords/{id}` | Oversized String / Array DoW | `create` with `fileName` > 260 chars or `originalParentIds` > 10 items | `PERMISSION_DENIED` |
| 11 | `users/{uid}/activityRecords/{id}` | Pre-Undone / Invalid Action Update | `update` changing `fileName` or reverting `undone: true -> false` | `PERMISSION_DENIED` |
| 12 | `users/{otherUid}/activityRecords` | Unauthorized List Scraping | User A lists User B's `activityRecords` | `PERMISSION_DENIED` |
