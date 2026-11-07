-- ============================================================================
-- ADDITIVE MIGRATION: doc_documents content persistence & schema cache refresh
-- ============================================================================

-- 1. Add content_json to doc_documents (preserves all existing records)
ALTER TABLE public.doc_documents 
ADD COLUMN IF NOT EXISTS content_json JSONB NOT NULL DEFAULT '{"sections": []}'::jsonb;

-- 2. Add archive tracking columns to doc_documents
ALTER TABLE public.doc_documents 
ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP WITH TIME ZONE;

-- 3. Create index for fast archive status filtering
CREATE INDEX IF NOT EXISTS idx_doc_documents_archived ON public.doc_documents(is_archived);

-- 4. Reload PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
