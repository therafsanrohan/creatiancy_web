-- ============================================================================
-- MIGRATION: 20261107000000_creatiancy_docs_foundation.sql
-- DESCRIPTION: Additive database schema for Creatiancy Document Portal (Docs)
-- AUTHOR: Senior Database Architect
-- ============================================================================

-- Ensure pgcrypto and uuid-ossp extensions exist
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. BUSINESS PROFILES
-- Separate profiles for Bangladesh (Creatiancy Limited) and International (Creatiancy LLC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_key TEXT UNIQUE NOT NULL CHECK (profile_key IN ('bd', 'international')),
    legal_entity_name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    currency_code CHAR(3) NOT NULL CHECK (currency_code IN ('BDT', 'USD')),
    country_code CHAR(2) NOT NULL,
    address_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    contact_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    registration_details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    tax_config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    payment_instructions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    letterhead_template_id UUID,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 2. CLIENT REGISTRY (DOCUMENT SCOPED)
-- Reusable client company and contact details for documents
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    address_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    country_code CHAR(2) NOT NULL DEFAULT 'BD',
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 3. DOCUMENT TEMPLATES
-- Reusable templates for Proposal, Quotation, NDA, and Agreement
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_profile_id UUID REFERENCES public.doc_business_profiles(id) ON DELETE SET NULL,
    document_type TEXT NOT NULL CHECK (document_type IN ('proposal', 'quotation', 'nda', 'agreement')),
    name TEXT NOT NULL,
    description TEXT,
    schema_version INTEGER NOT NULL DEFAULT 1,
    content_schema_json JSONB NOT NULL DEFAULT '{"sections": []}'::jsonb,
    default_actions_json JSONB NOT NULL DEFAULT '["view", "download", "print"]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 4. SERVICE CATALOG
-- Catalog of agency services with BDT and USD base rates
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_service_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    description TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'unit',
    default_bdt_rate NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    default_usd_rate NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 5. DOCUMENTS (PRIMARY METADATA & LIFECYCLE)
-- Primary record tracking life cycle: draft, published, accepted, signed, revoked, etc.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_profile_id UUID NOT NULL REFERENCES public.doc_business_profiles(id) ON DELETE RESTRICT,
    client_id UUID NOT NULL REFERENCES public.doc_clients(id) ON DELETE RESTRICT,
    document_number TEXT UNIQUE NOT NULL,
    document_type TEXT NOT NULL CHECK (document_type IN ('proposal', 'quotation', 'nda', 'agreement')),
    title TEXT NOT NULL,
    project_name TEXT NOT NULL,
    currency_code CHAR(3) NOT NULL CHECK (currency_code IN ('BDT', 'USD')),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'published', 'viewed', 'revision_requested', 'accepted', 'signed', 'declined', 'expired', 'revoked', 'superseded'
    )),
    content_json JSONB NOT NULL DEFAULT '{"sections": []}'::jsonb,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    archived_at TIMESTAMP WITH TIME ZONE,
    current_version_id UUID,
    active_access_id UUID,
    created_by UUID,
    published_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 6. DOCUMENT VERSIONS (IMMUTABLE SNAPSHOTS)
-- Freezes document content, client data, profile, and pricing upon publication
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    content_json JSONB NOT NULL DEFAULT '{"sections": []}'::jsonb,
    client_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    business_profile_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    pricing_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    actions_snapshot_json JSONB NOT NULL DEFAULT '["view"]'::jsonb,
    letterhead_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    document_hash TEXT NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by UUID,
    CONSTRAINT doc_versions_document_id_version_key UNIQUE (document_id, version_number)
);

-- Set foreign key for current_version_id now that doc_versions exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_doc_documents_current_version'
    ) THEN
        ALTER TABLE public.doc_documents 
        ADD CONSTRAINT fk_doc_documents_current_version 
        FOREIGN KEY (current_version_id) REFERENCES public.doc_versions(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ============================================================================
-- 7. DOCUMENT LINE ITEMS (EDITABLE IN DRAFTS, SNAPSHOTTED IN VERSIONS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.doc_service_catalog(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    unit TEXT NOT NULL DEFAULT 'unit',
    quantity NUMERIC(12, 2) NOT NULL DEFAULT 1.00 CHECK (quantity >= 0),
    unit_price NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
    discount_type TEXT CHECK (discount_type IN ('percentage', 'fixed')),
    discount_value NUMERIC(15, 2) DEFAULT 0.00 CHECK (discount_value >= 0),
    tax_rate NUMERIC(5, 2) DEFAULT 0.00 CHECK (tax_rate >= 0),
    line_subtotal NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 8. DOCUMENT PAYMENT MILESTONES (FOR QUOTATIONS & AGREEMENTS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_payment_milestones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    percentage NUMERIC(5, 2) CHECK (percentage >= 0 AND percentage <= 100),
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (amount >= 0),
    due_condition TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 9. DOCUMENT ACCESS LINKS (HIGH-ENTROPY OPAQUE BEARER TOKENS)
-- Only SHA-256 hash of the bearer token is stored on disk
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_access_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    token_hash TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    otp_policy TEXT NOT NULL DEFAULT 'none' CHECK (otp_policy IN ('none', 'optional', 'mandatory')),
    allowed_actions_json JSONB NOT NULL DEFAULT '["view", "download", "print"]'::jsonb,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Link active_access_id in doc_documents
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_doc_documents_active_access'
    ) THEN
        ALTER TABLE public.doc_documents 
        ADD CONSTRAINT fk_doc_documents_active_access 
        FOREIGN KEY (active_access_id) REFERENCES public.doc_access_links(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ============================================================================
-- 10. DOCUMENT AUDIT & VIEW EVENTS
-- Append-only event store capturing timeline
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    document_version_id UUID REFERENCES public.doc_versions(id) ON DELETE SET NULL,
    access_link_id UUID REFERENCES public.doc_access_links(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL CHECK (event_type IN (
        'document_created', 'document_updated', 'document_published',
        'public_link_created', 'public_link_opened', 'otp_requested',
        'otp_verified', 'revision_requested', 'document_accepted',
        'document_declined', 'signature_submitted', 'pdf_generated',
        'pdf_downloaded', 'document_print_requested', 'public_link_revoked',
        'billing_handoff_started', 'billing_handoff_completed', 'notification_failed'
    )),
    actor_type TEXT NOT NULL CHECK (actor_type IN ('staff', 'client', 'system')),
    actor_reference TEXT,
    ip_hash TEXT,
    user_agent_category TEXT,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 11. REVISION REQUESTS
-- Formal client requests for document adjustments
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_revision_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    document_version_id UUID NOT NULL REFERENCES public.doc_versions(id) ON DELETE RESTRICT,
    message TEXT NOT NULL,
    client_name TEXT,
    client_email TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID
);

-- ============================================================================
-- 12. APPROVALS & ACCEPTANCES
-- Records formal acceptance statement consent
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    document_version_id UUID NOT NULL REFERENCES public.doc_versions(id) ON DELETE RESTRICT,
    decision TEXT NOT NULL CHECK (decision IN ('accepted', 'declined')),
    signer_name TEXT NOT NULL,
    signer_email TEXT,
    designation TEXT,
    consent_text_snapshot TEXT NOT NULL,
    idempotency_key TEXT UNIQUE NOT NULL,
    accepted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 13. DIGITAL SIGNATURES
-- Captured signature strokes, typed representations, and verification evidence
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    document_version_id UUID NOT NULL REFERENCES public.doc_versions(id) ON DELETE RESTRICT,
    approval_id UUID REFERENCES public.doc_approvals(id) ON DELETE SET NULL,
    signer_name TEXT NOT NULL,
    designation TEXT NOT NULL,
    signer_email TEXT,
    signature_type TEXT NOT NULL CHECK (signature_type IN ('drawn', 'typed')),
    signature_data_payload TEXT NOT NULL, -- SVG path or sanitized base64 stroke data
    signature_storage_path TEXT,
    consent_text_snapshot TEXT NOT NULL,
    verification_method TEXT NOT NULL DEFAULT 'link_bearer' CHECK (verification_method IN ('link_bearer', 'email_otp')),
    audit_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    idempotency_key TEXT UNIQUE NOT NULL,
    signed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- 14. EXPORTS & RENDERED ARCHIVES
-- Log of generated PDFs with cryptographic file hashes
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_exports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    document_version_id UUID NOT NULL REFERENCES public.doc_versions(id) ON DELETE RESTRICT,
    export_type TEXT NOT NULL DEFAULT 'pdf_a4' CHECK (export_type IN ('pdf_a4', 'html_snapshot')),
    storage_path TEXT NOT NULL,
    file_hash TEXT NOT NULL,
    file_size_bytes BIGINT,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    generated_by UUID
);

-- ============================================================================
-- 15. BILLING HUB HANDOFFS
-- Decoupled idempotency bridge to Creatiancy Billing Hub
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.doc_billing_handoffs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.doc_documents(id) ON DELETE CASCADE,
    document_version_id UUID NOT NULL REFERENCES public.doc_versions(id) ON DELETE RESTRICT,
    billing_invoice_reference TEXT,
    status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'completed', 'failed')),
    idempotency_key TEXT UNIQUE NOT NULL,
    request_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    response_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE & LOOKUP INTEGRITY
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_doc_documents_number ON public.doc_documents(document_number);
CREATE INDEX IF NOT EXISTS idx_doc_documents_status ON public.doc_documents(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doc_documents_profile_type ON public.doc_documents(business_profile_id, document_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doc_documents_client ON public.doc_documents(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doc_versions_doc_id ON public.doc_versions(document_id, version_number);
CREATE INDEX IF NOT EXISTS idx_doc_access_links_hash ON public.doc_access_links(token_hash);
CREATE INDEX IF NOT EXISTS idx_doc_events_doc_timeline ON public.doc_events(document_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_doc_signatures_doc_version ON public.doc_signatures(document_id, document_version_id);
CREATE INDEX IF NOT EXISTS idx_doc_revision_requests_doc ON public.doc_revision_requests(document_id, status);
CREATE INDEX IF NOT EXISTS idx_doc_billing_handoffs_doc ON public.doc_billing_handoffs(document_id, status);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Strict least privilege: Authenticated staff can manage, public actions routed
-- through server-side token validation endpoints
-- ============================================================================
ALTER TABLE public.doc_business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_service_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_payment_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_access_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_revision_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doc_billing_handoffs ENABLE ROW LEVEL SECURITY;

-- Default policies for authenticated internal staff
CREATE POLICY "Staff can view business profiles" ON public.doc_business_profiles
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage business profiles" ON public.doc_business_profiles
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage clients" ON public.doc_clients
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage templates" ON public.doc_templates
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage service catalog" ON public.doc_service_catalog
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage documents" ON public.doc_documents
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage versions" ON public.doc_versions
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage line items" ON public.doc_line_items
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage payment milestones" ON public.doc_payment_milestones
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage access links" ON public.doc_access_links
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage events" ON public.doc_events
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage revision requests" ON public.doc_revision_requests
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can view approvals" ON public.doc_approvals
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can view signatures" ON public.doc_signatures
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage exports" ON public.doc_exports
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Staff can manage billing handoffs" ON public.doc_billing_handoffs
    FOR ALL USING (auth.role() = 'authenticated');

-- ============================================================================
-- SEED INITIAL BUSINESS PROFILES (IDEMPOTENT)
-- ============================================================================
INSERT INTO public.doc_business_profiles (
    profile_key,
    legal_entity_name,
    display_name,
    currency_code,
    country_code,
    address_json,
    contact_json,
    registration_details_json,
    payment_instructions_json
) VALUES 
(
    'bd',
    'Creatiancy Limited',
    'Creatiancy Bangladesh',
    'BDT',
    'BD',
    '{"street": "House 12, Road 4, Banani", "city": "Dhaka", "postal_code": "1213", "country": "Bangladesh"}'::jsonb,
    '{"email": "contact@creatiancy.com", "phone": "+880 1700 000000", "website": "https://creatiancy.com"}'::jsonb,
    '{"bin_tin": "BIN: 000-000-000-0000", "trade_license": "TRAD/DSCC/000000/2026"}'::jsonb,
    '{"bank_name": "City Bank PLC", "account_name": "Creatiancy Limited", "account_number": "1100000000001", "branch": "Banani Branch"}'::jsonb
),
(
    'international',
    'Creatiancy LLC',
    'Creatiancy International',
    'USD',
    'US',
    '{"street": "16192 Coastal Highway", "city": "Lewes", "state": "DE", "postal_code": "19958", "country": "United States"}'::jsonb,
    '{"email": "intl@creatiancy.com", "phone": "+1 302 000 0000", "website": "https://creatiancy.com"}'::jsonb,
    '{"ein": "EIN: 00-0000000", "state_of_formation": "Delaware"}'::jsonb,
    '{"wire_instructions": "Mercury Technologies Bank / Choice Financial Group", "routing_number": "091000022", "account_number": "300000000001"}'::jsonb
)
ON CONFLICT (profile_key) DO NOTHING;

