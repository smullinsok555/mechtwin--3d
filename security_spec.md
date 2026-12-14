# Firestore Security Specification — MechTwin 3D

## 1. Data Invariants
1. **PII Isolation (`users/{userId}`)**: A user profile document containing `email` and `displayName` may only be read (`get`), created, or updated by the authenticated, email-verified owner (`request.auth.uid == userId`). Collection-wide `list` queries on `users` are strictly denied.
2. **Garage Ownership (`garage_vehicles/{vehicleEntryId}`)**: Every saved vehicle belongs to a single verified user (`ownerId == request.auth.uid`). `ownerId` and `createdAt` are immutable after creation.
3. **Saved Library Ownership (`saved_items/{savedItemId}`)**: Every saved component, guide, or video is owned by `ownerId == request.auth.uid`. `itemType` is strictly restricted to `component`, `guide`, or `video`.
4. **Repair Progress Ownership & Bounded Steps (`repair_progress/{progressId}`)**: Repair checklists belong to `ownerId == request.auth.uid`, `completedSteps` is bounded to `<= 30` step numbers, and `status` is strictly `in_progress` or `completed`.
5. **Path ID Hardening & Temporal Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has explicit `.size()` bounds, and `createdAt` / `updatedAt` must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/write to `/users/user_1`.
2. Unverified email token (`email_verified: false`) attempting to write `/garage_vehicles/v1`.
3. Cross-tenant `get` on `/users/other_uid` by an authenticated user.
4. Cross-tenant `list` query on `/garage_vehicles` without `where('ownerId', '==', auth.uid)`.
5. Identity spoofing on create: `/garage_vehicles/v2` with `ownerId: "victim_uid"`.
6. Shadow field injection on create: `/saved_items/s1` with extra field `isAdmin: true`.
7. Shadow field injection on update: updating `/users/u1` with an unwhitelisted key `role: "admin"`.
8. Immutable field tampering: updating `ownerId` or `createdAt` on `/repair_progress/r1`.
9. Client-forged timestamp: creating `/garage_vehicles/v3` with backdated `createdAt`.
10. ID poisoning: creating `/garage_vehicles/` with a 500-character or slash-containing ID.
11. Unbounded array DoS: creating `/repair_progress/r2` with 200 items in `completedSteps`.
12. Oversized string payload: writing a 10KB `notes` field on `/garage_vehicles/v4`.
