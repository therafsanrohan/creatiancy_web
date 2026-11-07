import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { publicRevisionRequestSchema } from '@/services/validation'
import { hashBearerToken } from '@/services/security'
import { DocumentService } from '@/services/documents'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params
    const body = await request.json()
    const supabase = await createClient()

    const tokenHash = hashBearerToken(token)

    // 1. Verify access link
    const { data: link, error: linkErr } = await supabase
      .from('doc_access_links')
      .select('*, document:doc_documents(*)')
      .eq('token_hash', tokenHash)
      .single()

    if (linkErr || !link || !link.document) {
      return NextResponse.json(
        { error: { code: 'INVALID_DOCUMENT_LINK', message: 'Document link is invalid.' } },
        { status: 403 }
      )
    }

    if (link.revoked_at || (link.expires_at && new Date(link.expires_at) < new Date())) {
      return NextResponse.json(
        { error: { code: 'LINK_EXPIRED', message: 'Document link has expired or been revoked.' } },
        { status: 403 }
      )
    }

    // 2. Validate revision request
    const validated = publicRevisionRequestSchema.safeParse({
      token,
      document_version_id: body.document_version_id,
      message: body.message,
      client_name: body.client_name,
      client_email: body.client_email,
    })

    if (!validated.success) {
      const err = validated.error as any
      return NextResponse.json(
        { error: { code: 'VALIDATION_FAILED', message: err.issues?.[0]?.message || 'Validation failed' } },
        { status: 400 }
      )
    }

    // 3. Insert revision request
    const { data: revRequest, error: revErr } = await supabase
      .from('doc_revision_requests')
      .insert({
        document_id: link.document_id,
        document_version_id: validated.data.document_version_id,
        message: validated.data.message,
        client_name: validated.data.client_name || null,
        client_email: validated.data.client_email || null,
        status: 'pending',
      })
      .select()
      .single()

    if (revErr || !revRequest) {
      return NextResponse.json(
        { error: { code: 'SUBMISSION_FAILED', message: revErr?.message || 'Failed to submit revision request.' } },
        { status: 500 }
      )
    }

    // 4. Update document status to revision_requested
    await supabase
      .from('doc_documents')
      .update({
        status: 'revision_requested',
        updated_at: new Date().toISOString(),
      })
      .eq('id', link.document_id)

    // 5. Log revision event
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: link.document_id,
      versionId: validated.data.document_version_id,
      accessLinkId: link.id,
      eventType: 'revision_requested',
      actorType: 'client',
      actorReference: validated.data.client_email || validated.data.client_name || 'Client',
      metadata: { message: validated.data.message },
    })

    return NextResponse.json({ success: true, revision: revRequest })
  } catch (err: any) {
    console.error('Revision error:', err)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message || 'Internal server error.' } },
      { status: 500 }
    )
  }
}
