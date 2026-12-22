# Security Specification — BAM AI Helpdesk Automation

## 1. Data Invariants
1. **Verified Identity**: Every read and write (except unauthenticated health probes) requires a verified Google email (`request.auth != null && request.auth.token.email_verified == true`).
2. **RBAC Enforcement**: `admins` and `operators` documents can only be modified by verified admins. Users cannot self-assign admin or operator roles.
3. **Workspace Isolation**: Every workspace collection document must carry `workspaceId == 'bam-primary'` and every `list` query explicitly enforces `resource.data.workspaceId == 'bam-primary'`.
4. **Immutable Forensic Trails**: `aiDecisions`, `actionExecutions`, and `auditLogs` are append-only (no `update` or `delete` from non-admins; in fact `auditLogs` and `aiDecisions` forbid updates completely).
5. **Terminal State Locking**: Once a `humanReviews` document leaves `PENDING` (`APPROVED`, `REJECTED`, `CORRECTED`), non-admins cannot alter its status again.
6. **Temporal Integrity**: `createdAt` must equal `request.time` on `create`, remain unchanged on `update`, and `updatedAt` must equal `request.time` on `update`.
7. **Strict Key & Size Bounds**: Every `create` enforces `hasAll` + `hasOnly` and every `update` uses action-based `affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`. Every string and list has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unverified Admin Email Spoof**: `{ auth: { email: 'mbreshtanid@gmail.com', email_verified: false } }` reading `/tickets`.
2. **Shadow Field Injection on Rule Create**: Creating `/rules/rule-1` with extra field `isSuperAdmin: true`.
3. **Owner UID Spoofing on Ticket Create**: Creating `/tickets/82717` with `ownerUid: 'other-user-uid'`.
4. **Mass Assignment on Rule Update**: Updating `/rules/rule-1` altering immutable `createdAt` or `workspaceId`.
5. **Self-Assigned Admin**: Non-admin creating `/admins/{uid}` with `{ role: 'ADMIN' }`.
6. **Oversized ID Poisoning**: Creating `/tickets/` with a 200-char ID or invalid characters (`foo$bar`).
7. **Oversized String DoS**: Creating `/tickets/1` with `description` of 10,000 characters.
8. **Type Poisoning on Confidence**: Updating `/rules/rule-1` with `minimumConfidence: 1.8` or `"high"`.
9. **Audit Log Tampering**: Updating or deleting an existing `/auditLogs/log-1` document.
10. **Human Review State Re-open**: Non-admin updating a `REJECTED` `/humanReviews/5001` back to `PENDING`.
11. **Backdated Timestamp**: Creating `/tickets/1` with client-provided `createdAt: Timestamp(2020-01-01)`.
12. **Unbounded Array Poisoning**: Creating `/aiDecisions/1` with `missingInformation` containing > 20 items or non-string first element.
