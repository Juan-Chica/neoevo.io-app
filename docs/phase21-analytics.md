# Phase 21 — Visitor analytics & customer conversion tracking

## Review first
- Phase 21 remains on its own review branch; Phase 20 and production are unaffected.
- Open the office, choose **Privacy & analytics → Allow analytics**, and explore.
- Reopen Privacy & analytics and choose **Review the analytics dashboard**; alternatively visit `/analytics-preview` on the Git branch preview.
- Select **This tab** to see the actual signals recorded after opt-in; select **Sample data** to explore a fictional report with 7/30/90-day filters.
- Review collection stays in session storage (or memory if unavailable). There is no analytics network request on a preview host, even if the live flag is erroneously enabled. No report is public on the main domain.
- Opting out clears tab-local signals and stops future collection; already delivered production signals cannot be retracted.

## Measurement
The event allowlist contains only explicit product codes and an opaque random tab ID. Receipt dates are assigned on the database. No names, emails, phone numbers, user IDs, messages, form fields, URLs, search queries, exact location, or user agent are part of the analytics payload. The application does not store IP addresses in its analytics table (normal network/provider logs are separate). Repeated visits/actions in the same tab are deduplicated per surface, event and target, including reloads. Counts are tracked/opted-in sessions, not identified people. Guided tour stops are excluded from organic-destination counts; tour activity is measured separately. Demo activity is not a booking or message. Consultation success is only counted after the booking service confirms a saved row, and message success only after EmailJS resolves successfully. Calls/SMS/email links are intents, not confirmed communications. Analytics is best-effort (delivery/network blocking can undercount). Browser signals are not proof of a customer, transaction, or booking.

## Verification
- Run `node --test tests/*.test.mjs` and `npm run test:analytics-db`. The latter uses in-memory PostgreSQL (PGlite, dev-only) with simulated Supabase roles and JWT claims; it does not connect to any hosted database. Anonymous read/update/delete/RPC denials, allowlist, duplicates, server-assigned timestamp, owner access and 7/30/90-day reports passed. This verifies SQL and RLS logic locally, but it does not replace hosted staging verification.

## Database rollout — NOT performed
The production read-only audit found no visitor-events table and the existing account has no analytics-admin claim. Staging returned a connection timeout. No schema changes, auth changes, client enrollment or production writes were performed. Keep `VITE_NEOEVO_ANALYTICS_ENABLED` unset until rollout approval.

1. Restore staging access. Review `phase21-analytics-schema.sql` with the security team and generate a versioned Supabase migration via the CLI on the staging/local schema. Rehearse a new-table-only migration. Do not modify existing bookings, auth or CRM policies in this work.
2. Verify RLS/grants with anon, non-owner authenticated, and explicitly authorized owner roles. Anon should insert only allowed codes into approved columns, never read, update/delete or call report; unauthorized authenticated users must not read or call report; only a staff owner claim in server-controlled app_metadata may read the report. Test invalid events, duplicates, server timestamp, empty results and 7/30/90 UTC ranges; run security/performance advisors.
3. Separately approve a retention plan: keep at most 90 days, schedule a privileged daily deletion of rows with `received_at < now() - interval '90 days'` (no public delete). Set request/rate limits at a controlled ingest gateway or other platform-level protection before enabling live analytics. The schema's unique constraint bounds duplicate signals per ID, but a public client can fabricate IDs or signals. Do not treat telemetry as authoritative sales evidence.
4. Before production, complete the previously planned security containment of existing booking policies and verify booking/email flow. The read-only audit found anonymous read/update/delete policies on bookings; these are outside the analytics schema and remain unchanged.
5. Once approved, apply the reviewed migration, grant the **specific verified NeoEvo owner** `app_metadata.neoevo_analytics_admin=true` via authorized admin tooling (never user-editable user_metadata); refresh their session. Preview remains isolated. Set the Vercel production-only build variable `VITE_NEOEVO_ANALYTICS_ENABLED=true` and redeploy production. Only `neoevo.io` / `www.neoevo.io` can emit live telemetry.
6. Verify opt-in, the anonymous insert endpoint, protected report at `/dashboard/analytics`, logout protection, duplicate suppression, and privacy opt-out. Existing dashboard booking/project metrics remain independent.
7. To stop collection, remove the Vercel flag and redeploy; separately revoke anon INSERT if needed. Keep existing CRM/routes unchanged. Do not drop events without review.
