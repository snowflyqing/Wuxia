# Firestore Security Specification (`leaderboard`)

## 1. Data Invariants
1. Every document in `/leaderboard/{entryId}` represents public, non-PII gameplay high-score metrics belonging strictly to the authenticated user whose UID matches `entryId` and `data.uid`.
2. Zero PII (`email`, `phone`, `address`, OAuth tokens) is ever stored in `/leaderboard`.
3. `createdAt` and `uid` are immutable after document creation; `createdAt` and `updatedAt` must equal `request.time`.
4. Unauthenticated/unverified users cannot create, update, or delete any leaderboard document; list queries are bounded (`<= 50`) and check `resource.data`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unauthenticated Create**: Create `/leaderboard/u1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Create with `email_verified: false` -> `PERMISSION_DENIED`.
3. **UID Spoofing**: Authenticated as `u1`, create `/leaderboard/u2` or set `uid: "u2"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Create with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Oversized `playerName`**: Create with 200-char `playerName` (`> 20`) -> `PERMISSION_DENIED`.
6. **Invalid `sectId`**: Create with `sectId: "shaolin"` -> `PERMISSION_DENIED`.
7. **Negative / Overflow Score or Combat Power**: Create with `bestScore: -10`, `combatPower: -1`, `combatPower: 99999999`, or `level: 99` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: Create with `createdAt` not matching `request.time` -> `PERMISSION_DENIED`.
9. **Immutable `createdAt` Tampering**: Update changing `createdAt` -> `PERMISSION_DENIED`.
10. **Cross-Owner Update**: Authenticated as `u1`, update `/leaderboard/u2` -> `PERMISSION_DENIED`.
11. **Invalid `entryId` Path Poisoning**: Write to `/leaderboard/bad$id!` -> `PERMISSION_DENIED`.
12. **Unbounded List Scrape**: List `/leaderboard` with `limit(500)` -> `PERMISSION_DENIED`.
