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
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to archive documents.' } },
        { status: 401 }
      )
    }

    // 2. Update document archive status
    const { data: updated, error: updateErr } = await supabase
      .from('doc_documents')
      .update({
        is_archived: true,
        archived_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id, document_number, is_archived')
      .single()

    if (updateErr || !updated) {
      return NextResponse.json(
        { error: { code: 'ARCHIVE_FAILED', message: updateErr?.message || 'Failed to archive document.' } },
        { status: 500 }
      )
    }

    // 3. Record audit event
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: id,
      eventType: 'document_archived',
      actorType: 'staff',
      actorReference: user.id,
      metadata: { documentNumber: updated.document_number },
    })

    return NextResponse.json({ success: true, document: updated })
  } catch (err: any) {
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message } },
      { status: 500 }
    )
  }
}

