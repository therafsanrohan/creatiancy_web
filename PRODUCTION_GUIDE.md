# Creatiancy Document Portal - Production Operations & Deployment Guide

**Version:** 1.0.0 (Production Release)  
**Date:** November 2026  
**Module:** Creatiancy Docs (`apps/admin/src/app/dashboard/documents/` & `/p/[token]`)

---

## 1. Architecture & Security Overview

Creatiancy Docs is an internal document management and delivery platform built for Creatiancy Limited (Bangladesh) and Creatiancy LLC (International).

### Core Architecture Highlights:
- **Internal Admin Module:** Authenticated under `/dashboard/documents` using Supabase SSR authentication and Next.js 16.
- **Client Public Portal:** Accessible at `/p/[token]` with zero login or registration required.
- **Cryptographic Bearer Security:** Public links use 256-bit random tokens (`base64url`). The database stores **only** SHA-256 hashes (`doc_access_links.token_hash`).
- **Immutable Version Snapshots:** Publishing a document freezes content into `doc_versions` with an immutable SHA-256 document content hash.
- **Decimal-Safe Financial Arithmetic:** All financial computations (rates, quantities, line discounts, document discounts, and taxes) use integer minor-units with financial half-up rounding.
- **Zero Regression Boundary:** Completely decoupled from `creatiancy-billing-hub-v1` and public marketing pages (`apps/web`).

---

## 2. Database Migration Deployment

All document tables, indexes, constraints, and Row Level Security (RLS) policies are encapsulated in an additive, non-destructive SQL migration:

File: [`supabase/migrations/20261107000000_creatiancy_docs_foundation.sql`](file:///Users/macbook/creatiancy_web/creatiancy_web/supabase/migrations/20261107000000_creatiancy_docs_foundation.sql)

### How to Apply:
1. Open your **Supabase Dashboard** (`https://supabase.com/dashboard/project/ztqjozwrqhxvpvnljbkf`).
2. Navigate to the **SQL Editor**.
3. Copy and paste the contents of `20261107000000_creatiancy_docs_foundation.sql`.
4. Click **Run**.
5. *Verification:* Confirm that 15 tables prefixed with `doc_*` are created with RLS enabled, and that initial business profiles (`Creatiancy Limited` & `Creatiancy LLC`) are seeded.

---

## 3. Environment Variables Checklist

Ensure the following variables are present in `apps/admin/.env.local` and your production deployment environment:

```env
# Public Supabase Connection
NEXT_PUBLIC_SUPABASE_URL=https://ztqjozwrqhxvpvnljbkf.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_9UnR-ELpBUl5-wzPcCDz0Q_XVLHYuk7
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_9UnR-ELpBUl5-wzPcCDz0Q_XVLHYuk7

# Server-Side Verification
SUPABASE_URL=https://ztqjozwrqhxvpvnljbkf.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_9UnR-ELpBUl5-wzPcCDz0Q_XVLHYuk7
SUPABASE_JWKS_URL=https://ztqjozwrqhxvpvnljbkf.supabase.co/auth/v1/.well-known/jwks.json
```

---

## 4. Operational Workflows for Staff

### A. Creating a Document
1. Go to `http://localhost:3001/dashboard/documents` (or your production URL).
2. Click **Create Document** (`/dashboard/documents/new`).
3. **Step 1:** Select issuing entity (Creatiancy Limited / BDT vs. Creatiancy LLC / USD) and document template (Proposal, Quotation, NDA, Agreement).
4. **Step 2:** Select an existing client or enter new client company details.
5. **Step 3:** For Quotations/Proposals, add line items (manually or prefilled from the service catalog), configure discounts, and set milestone schedules.
6. **Step 4:** Review the live A4 preview on the right panel and click **Save Draft**.

### B. Publishing & Sharing with Clients
1. From the document details page (`/dashboard/documents/[id]`), review the draft.
2. Click **Publish Document**.
3. Choose the link expiration window (e.g. 30 days) and security OTP policy.
4. Click **Publish**.
5. Copy the generated single-use bearer link (`https://docs.creatiancy.com/p/{token}`).
6. Send the URL directly to the client via email or messaging.

### C. Client Review & Digital Signing
1. The client opens the link on any desktop, tablet, or smartphone.
2. The client navigates sections via the continuous reading layout or desktop Table of Contents.
3. If adjustments are required, the client clicks **Request Revision** and enters their feedback.
4. If approved, the client clicks **Accept & Sign**:
   - Types their legal name and designation.
   - Either freehand draws their signature on the touch/mouse canvas, or enters a styled typed signature.
   - Accepts the formal authorization consent statement.
   - Submits. The document status updates to `signed` with an immutable audit record.

### D. Billing Hub Invoice Handoff
1. Once a quotation is accepted or signed, staff can trigger the **Billing Handoff**.
2. The adapter idempotently maps the document reference, currency, and line items to the Billing Hub (`INV-CLTD-...` or `INV-CLLC-...`) without data re-entry.

---

## 5. Automated Verification Sign-Off

- **TypeScript Static Verification:**
  - `apps/admin`: `tsc --noEmit` → **0 errors**.
  - `apps/web`: `tsc --noEmit` → **0 errors**.
- **Automated Unit Tests:**
  - `node --test apps/admin/test/milestone2.test.mjs`: **6/6 passed**.
  - `node --test apps/admin/test/security-and-financials.test.mjs`: **7/7 passed**.
  - **Total:** **13/13 passed (100% pass rate)**.
- **Production Status:** Ready for deployment.

