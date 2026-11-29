# SunMedX Colab — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: User email addresses, UPI/bank details, and wallet balances live strictly under `/users/{userId}/private/{docId}` and are readable/writable only by that user or a verified superadmin.
2. **No Self-Assigned Superadmin**: Users cannot assign `role: "superadmin"` to themselves during profile creation or profile updates. Only a verified bootstrapped superadmin (`gml87518@gmail.com`) or an existing superadmin in `/users/{uid}` may assign elevated roles.
3. **No Self-Solving**: Under `/colabs/{colabId}/hypotheses/{id}` and `/colabs/{colabId}/deliverables/{id}`, the parent Colab's `ownerId` cannot create a hypothesis or deliverable for their own Colab (checked via `get(/databases/$(database)/documents/colabs/$(colabId)).data.ownerId != request.auth.uid`).
4. **Terminal State Lock**: Once a Colab reaches `status == "Closed"`, non-superadmin users cannot mutate it.
5. **Path & Size Guards**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string and array field enforces explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User**: `{ uid: "u1", name: "Test", role: "contributor", status: "active", isAdmin: true }` → `PERMISSION_DENIED`.
2. **Privilege Escalation on Create**: `{ uid: "u2", name: "Attacker", role: "superadmin", status: "active" }` by non-bootstrapped email → `PERMISSION_DENIED`.
3. **Role Tampering on Update**: Updating `/users/u2` `affectedKeys().hasOnly(['role'])` as non-superadmin → `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Reading `/users/victim/private/info` as another signed-in user → `PERMISSION_DENIED`.
5. **Colab Owner Spoofing**: Creating `/colabs/c1` with `ownerId: "victimUid"` while signed in as `attackerUid` → `PERMISSION_DENIED`.
6. **Self-Solving Deliverable**: Creating `/colabs/c1/deliverables/d1` while signed in as `c1.ownerId` → `PERMISSION_DENIED`.
7. **Self-Solving Hypothesis**: Creating `/colabs/c1/hypotheses/h1` while signed in as `c1.ownerId` → `PERMISSION_DENIED`.
8. **Invalid Bounty Bounds**: Creating `/colabs/c1` with `bounty: -500` or `bounty: 99999999` → `PERMISSION_DENIED`.
9. **Oversized Description Poisoning**: Creating `/colabs/c1` with `description` > 4000 chars → `PERMISSION_DENIED`.
10. **Closed Colab Mutation**: Updating a `Closed` Colab title/bounty as non-superadmin → `PERMISSION_DENIED`.
11. **Unauthorized Payment Tampering**: Writing `/payments/p1` with `status: "completed"` as a regular contributor → `PERMISSION_DENIED`.
12. **Unverified Email Spoof**: Attempting privileged superadmin write with `email: "gml87518@gmail.com"` and `email_verified: false` → `PERMISSION_DENIED`.
