# Ushodaya Handlooms — Security Specification (Phase 0)

## 1. Data Invariants
1. Only authenticated verified administrators (`email == 'ushodayasarees@gmail.com' && email_verified == true` or doc present in `/admins/{uid}`) may create/update/delete `products`, `categories`, `inventory`, `coupons`, `banners`, and `settings`.
2. Commercial purchase prices (`purchasePrice`) live strictly in `/inventory/{productId}` and never on public `/products/{productId}` documents.
3. Public product reads (`get`, `list`) only return documents where `status == 'published'`.
4. User profiles (`/users/{userId}`) contain PII (email, phone, addresses) and are readable/writable strictly by `isOwner(userId)` or `isAdmin()`. Users cannot inject `role` or `isAdmin` fields.
5. Customers can create `/orders/{orderId}` only with their own `userId`, `status == 'Pending'`, and `paymentStatus == 'Pending'`. Only admins may update order `paymentStatus`, `trackingNumber`, `courierName`, or fulfill/advance status. Customers may only cancel their own order while it is `Pending` or `Confirmed`.
6. Once an order reaches a terminal status (`Delivered`, `Cancelled`, `Returned`), non-admin updates are strictly blocked.
7. All document IDs are hardened via `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and all strings/arrays carry explicit `.size()` limits.
8. Every `create` enforces `hasAll` + `hasOnly` and `createdAt == request.time`. Every `update` invokes `isValid[Entity](incoming())`, uses `affectedKeys().hasOnly(...)`, enforces immutability on owner/createdAt fields, and requires `updatedAt == request.time`.
9. Wholesale enquiries and newsletter subscriptions allow validated `create` with initial `status == 'New'` (zero PII exposure: `get`/`list`/`update`/`delete` are strictly `isAdmin()`).

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unverified Admin Spoof**: `auth = { email: 'ushodayasarees@gmail.com', email_verified: false }` attempting `DELETE /products/prod-1`.
2. **Self-Assigned Admin Role**: Customer writing `{ uid, ..., role: 'admin', isAdmin: true }` to `/users/{uid}`.
3. **Price/Total Tampering Update**: Customer updating `/orders/{orderId}` with `{ totalAmount: 1, updatedAt: serverTime }`.
4. **Payment Status Forgery on Create**: Customer creating `/orders/{orderId}` with `{ paymentStatus: 'Verified', status: 'Confirmed' }`.
5. **Commercial Cost Snooping**: Non-admin attempting `GET /inventory/prod-1`.
6. **PII Cross-User Read**: Customer A attempting `GET /users/customer-B`.
7. **Unscoped Order List Scraping**: Customer attempting `LIST /orders` without `where('userId', '==', auth.uid)`.
8. **Draft Product Leak**: Public visitor attempting `GET /products/draft-saree`.
9. **Terminal State Resurrection**: Customer updating a `Delivered` order back to `Pending`.
10. **Shadow Field Injection**: Writing `{ ..., __proto__: 'x', extraFlag: true }` to `/reviews/r1`.
11. **ID Poisoning Attack**: Creating `/wholesaleEnquiries/` with a 1500-char ID or invalid characters (`../evil`).
12. **Value Poisoning / Oversized Array**: Updating `/users/{uid}` with `wishlist` containing 51 items or non-string element `[123]`.
