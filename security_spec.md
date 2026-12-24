# Security Specification — Nasaq Firestore Rules

## 1. Data Invariants
1. **Default Deny**: No path is accessible unless explicitly matched and permitted.
2. **PII Isolation (`website_requests`)**: `clientEmail` and `whatsapp` are strictly private. Only verified administrators (`isAdmin()`) or the authenticated owner (`resource.data.ownerUid == request.auth.uid`) may `get` or `list` requests.
3. **Creation Integrity (`website_requests`)**: Every newly created request must start with `status == 'new'`, pass full schema/type/size validation, match `request.time` for `createdAt` and `updatedAt`, and forbid extra shadow keys via `hasOnly()`.
4. **Immutable Fields**: `createdAt`, `clientSessionId`, and `ownerUid` cannot be modified after creation.
5. **Terminal State Lock**: Once `status == 'completed'`, non-admin owners cannot mutate the request.
6. **Public Comments Hygiene (`comments`)**: Contains zero email/phone PII. Strictly bounded length (`content <= 600`, `authorName <= 80`), no shadow keys, immutable after creation for non-admins.
7. **Admin Allowlist (`/admins/{adminUid}`)**: Client writes are permanently forbidden (`allow write: if false`).

## 2. Dirty Dozen Malicious Payloads
1. Unauthenticated `list` on `/website_requests` -> `PERMISSION_DENIED`.
2. Unauthenticated `get` on `/website_requests/{id}` -> `PERMISSION_DENIED`.
3. Non-owner authenticated user attempting `get` on another user's `/website_requests/{id}` -> `PERMISSION_DENIED`.
4. Spoofed `create` on `/website_requests` with `status: "completed"` -> `PERMISSION_DENIED`.
5. Shadow field injection (`isAdmin: true`, `verified: true`) on `/website_requests` `create` -> `PERMISSION_DENIED`.
6. Forged `ownerUid` pointing to a different user on `/website_requests` `create` -> `PERMISSION_DENIED`.
7. Client-forged `createdAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`.
8. Oversized ID (`'a'.repeat(200)`) or invalid regex ID (`'../bad'`) -> `PERMISSION_DENIED`.
9. Value poisoning: invalid `paletteId`, oversized `projectGoal` (>1500 chars), or malformed `clientEmail` -> `PERMISSION_DENIED`.
10. Unauthenticated `create` attempting to modify `/admins/{uid}` -> `PERMISSION_DENIED`.
11. Shadow field injection (`email: "victim@x.com"`) on `/comments` `create` -> `PERMISSION_DENIED`.
12. Email spoofing: user claiming `ediymoha@gmail.com` with `email_verified: false` attempting admin `list` -> `PERMISSION_DENIED`.
