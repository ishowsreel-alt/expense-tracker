# PocketWise Security Specification

## 1. Data Invariants
1. Every document inside `/users/{userId}` and its subcollections (`expenses`, `goals`, `subscriptions`, `challenges`, `groupSplits`) belongs strictly to `userId` and is readable/writable only by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. PII (`email`) exists only in `/users/{userId}` and never in `/leaderboard/{userId}` or any public collection.
3. All document IDs (`userId`, `expenseId`, `goalId`, `subId`, `challengeId`, `splitId`) must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
4. All timestamp fields (`createdAt`, `updatedAt`) must equal `request.time` on write, and `createdAt` and `userId` / `uid` are immutable on update.
5. All strings carry explicit `.size()` bounds synced with `firebase-blueprint.json`; numeric amounts are bounded and non-negative where required.
6. Every `allow update` executes `isValid[Entity](incoming())` and constrains modified fields with `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
7. Completed challenges (`status == 'completed'`) and completed goals can only be reset or updated via explicit allowed action transitions.
8. Public `/leaderboard/{userId}` exposes strictly non-PII alias and progress metrics; users may only write their own entry.

## 2. Adversarial "Dirty Dozen" Payloads Tested
1. **Cross-user expense read**: User B attempts `get /users/userA/expenses/exp1` -> DENIED.
2. **Cross-user profile read (PII)**: User B attempts `get /users/userA` -> DENIED.
3. **Spoofed `userId` on create**: User A creates `/users/userA/expenses/exp1` with `userId: "userB"` -> DENIED.
4. **Shadow field injection**: User A creates expense with extra field `isAdmin: true` -> DENIED (`hasOnly`).
5. **Unverified email write**: Token with `email_verified: false` writes to `/users/userA` -> DENIED.
6. **ID poisoning**: Expense created with 200-char ID or invalid chars (`../bad`) -> DENIED (`isValidId`).
7. **Negative expense amount**: Expense created with `amount: -500` -> DENIED.
8. **Client-spoofed timestamp**: Expense created with `createdAt: "2020-01-01"` -> DENIED (`request.time`).
9. **Immutable owner overwrite**: Update expense changing `userId` or `createdAt` -> DENIED.
10. **Unbounded description (DoW)**: Expense description length 5,000 -> DENIED (`size() <= 140`).
11. **Unbounded participants list**: GroupSplit with 50 participants -> DENIED (`size() <= 10`).
12. **Blanket leaderboard PII leak**: Writing `email` into `/leaderboard/userA` -> DENIED (`hasOnly`).
