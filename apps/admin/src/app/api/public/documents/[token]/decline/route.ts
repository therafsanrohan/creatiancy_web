import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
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

    // 2. Insert decline record in doc_approvals
    await supabase.from('doc_approvals').insert({
      document_id: link.document_id,
      document_version_id: body.document_version_id,
      decision: 'declined',
      signer_name: body.client_name || 'Client',
      signer_email: body.client_email || null,
      consent_text_snapshot: body.reason || 'Client declined the offer',
      idempotency_key: `decline-${link.document_id}-${Date.now()}`,
    })

    // 3. Update document status
    await supabase
      .from('doc_documents')
      .update({
        status: 'declined',
        updated_at: new Date().toISOString(),
      })
      .eq('id', link.document_id)

    // 4. Log event
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: link.document_id,
      versionId: body.document_version_id,
      accessLinkId: link.id,
      eventType: 'document_declined',
      actorType: 'client',
      actorReference: body.client_name || 'Client',
      metadata: { reason: body.reason },
    })

    return NextResponse.json({ success: true, message: 'Document decline recorded.' })
  } catch (err: any) {
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message } },
      { status: 500 }
    )
  }
}

