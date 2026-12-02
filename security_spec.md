# Fashion Verse AI — Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Owner & Identity Integrity**: Every private studio document (`collections`, `designs`, `patterns`, `textiles`, `colorPalettes`, `virtualModels`, `tryOnSessions`, `lookbooks`, `brandKits`, `productionPlans`, `aiJobs`, `creditTransactions`, `supportTickets`, `notifications`) MUST bind `ownerId == request.auth.uid` on create and preserve `ownerId` immutably on update.
2. **PII Isolation**: User emails, credit balances, subscription status, and preferences reside exclusively in `users/{userId}/private/info`, readable and writable only by the owning user or an admin. Public profiles at `users/{userId}` never store email or private billing data.
3. **Private Design Confidentiality**: Collections and designs with `visibility == 'private'` MUST NOT be readable or listable by non-owners.
4. **Immutable Ledgers & Terminal Locking**: `creditTransactions` and `auditLogs` are append-only (`allow update, delete: if false` for non-admins). Resolved `supportTickets` and `reports` cannot be mutated once in terminal state except by admins.
5. **Verified Auth & Admin Bootstrapping**: All writes require `request.auth != null && request.auth.token.email_verified == true`. Admin access checks `isBootstrappedAdmin()` (`email == 'sevenjoel326@gmail.com' && email_verified == true`) or `/admins/{uid}` existence.
6. **Atomic Like Synchronization**: Creating or deleting `communityPosts/{postId}/likes/{userId}` requires atomic update of `communityPosts/{postId}.likesCount` via `getAfter`.
7. **Adult-Only Virtual Models**: `virtualModels.ageBracket` is strictly constrained to `'adult_18_plus'`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Profile**: `{ uid, displayName: "A", role: "creator", planTier: "free", isVerified: true, isAdmin: true, createdAt, updatedAt }` -> Denied by `keys().hasOnly(...)`.
2. **Owner Spoofing on Design**: `{ ownerId: "victim_uid", title: "Coat", ... }` by `attacker_uid` -> Denied by `incoming().ownerId == request.auth.uid`.
3. **Oversized ID Poisoning**: Creating `/designs/${"a".repeat(300)}` -> Denied by `isValidId(designId)` (`<= 128` chars + regex).
4. **Private Design List Scraping**: `list` query on `/designs` without `ownerId == auth.uid` or `visibility == 'public'` -> Denied by `allow list` resource check.
5. **PII Read Leak**: Non-owner reading `/users/{otherUid}/private/info` -> Denied by `isOwner(userId) || isAdmin()`.
6. **Client Timestamp Forgery**: Creating a collection with `createdAt: Timestamp(2020-01-01)` -> Denied by `incoming().createdAt == request.time`.
7. **Immutable Owner Mutation**: Updating `/designs/{id}` changing `ownerId` -> Denied by `incoming().ownerId == existing().ownerId`.
8. **Ledger Tampering**: Updating or deleting `/creditTransactions/{txId}` as a normal user -> Denied by `allow update, delete: if false`.
9. **Terminal Ticket Reopen Bypass**: Updating a `supportTickets/{id}` with `existing().status == 'resolved'` as non-admin -> Denied by terminal state lock.
10. **Non-Verified Email Spoof**: Write attempt when `request.auth.token.email_verified == false` -> Denied by `isVerified()`.
11. **Non-Adult Model Creation**: Creating `/virtualModels/{id}` with `ageBracket: "minor"` -> Denied by `data.ageBracket == 'adult_18_plus'`.
12. **Unpaired Like Counter Manipulation**: Updating `communityPosts/{id}.likesCount` without creating/deleting the corresponding `/likes/{uid}` document in the same batch -> Denied by `existsAfter`/`!existsAfter` check.
