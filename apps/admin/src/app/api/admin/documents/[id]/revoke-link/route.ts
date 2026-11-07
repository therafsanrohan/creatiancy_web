import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { DocumentService } from '@/services/documents'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    // 1. Verify staff authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to revoke links.' } },
        { status: 401 }
      )
    }

    // 2. Find active access link for document
    const { data: doc, error: docErr } = await supabase
      .from('doc_documents')
      .select('id, active_access_id, document_number')
      .eq('id', id)
      .single()

    if (docErr || !doc || !doc.active_access_id) {
      return NextResponse.json(
        { error: { code: 'NO_ACTIVE_LINK', message: 'No active access link found for this document.' } },
        { status: 404 }
      )
    }

    // 3. Mark link revoked
    await supabase
      .from('doc_access_links')
      .update({
        revoked_at: new Date().toISOString(),
      })
      .eq('id', doc.active_access_id)

    // 4. Update document status if still published
    await supabase
      .from('doc_documents')
      .update({
        status: 'revoked',
        updated_at: new Date().toISOString(),
      })
      .eq('id', doc.id)

    // 5. Append audit log
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: doc.id,
      accessLinkId: doc.active_access_id,
      eventType: 'public_link_revoked',
      actorType: 'staff',
      actorReference: user.id,
      metadata: { documentNumber: doc.document_number },
    })

    return NextResponse.json({ success: true, message: 'Public link revoked successfully.' })
  } catch (err: any) {
    console.error('Revoke error:', err)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message || 'Internal server error.' } },
      { status: 500 }
    )
  }
}

