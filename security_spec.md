# Security Specification — MobilMålet

## Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read or modified by the verified authenticated user whose `uid === userId`, and `uid` and `createdAt` are immutable.
2. A `JoinCode` at `/joinCodes/{code}` cannot be listed/scraped (`allow list: if false;`), can only be created atomically alongside `/families/{familyId}` by the owner (`existsAfter`), and cannot be updated or deleted.
3. A `FamilyWorkspace` at `/families/{familyId}` cannot be listed (`allow list: if false;`), and can only be read by `ownerUid` or a UID listed in `memberUids` (bounded `<= 6`).
4. Only `ownerUid` (parent) may modify `earnedSelfNok`, `targetNok`, `phoneModel`, `parentPin`, and `history`. Teen members in `memberUids` may ONLY modify `jobs`, `notifications`, and `updatedAt`, preventing self-payout tampering.
5. All writes enforce `request.auth.token.email_verified == true`, strict `keys().hasAll(...)` / `keys().hasOnly(...)`, strict string `.size()` bounds, regex ID checks, and server-verified timestamps (`request.time`).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/families/fam1` -> DENIED
2. Unverified email (`email_verified: false`) write -> DENIED
3. List query (`allow list`) on `/joinCodes` or `/families` or `/users` -> DENIED
4. Shadow field injection (`isAdmin: true`) on `/families/{id}` create/update -> DENIED
5. Teen (`memberUids` non-owner) attempting to update `earnedSelfNok` or `history` -> DENIED
6. Teen attempting to change `ownerUid` or `parentPin` -> DENIED
7. Creating `/families/{id}` with `ownerUid` set to another user's UID -> DENIED
8. Creating `/joinCodes/{code}` without a matching `/families/{familyId}` (`existsAfter` check) -> DENIED
9. Joining a family by overwriting `memberUids` to remove existing members -> DENIED
10. Joining a family when `memberUids.size() >= 6` -> DENIED
11. Injecting oversized strings (`phoneModel` > 80 chars or invalid `familyId` chars) -> DENIED
12. Client-forged `createdAt` or `updatedAt` not matching `request.time` -> DENIED
