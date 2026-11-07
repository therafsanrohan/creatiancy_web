import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { DocumentService } from '@/services/documents'
import { generateSecureBearerToken, hashBearerToken } from '@/services/security'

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
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to generate new links.' } },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const expiresInDays = body.expires_in_days || 30
    const otpPolicy = body.otp_policy || 'none'
    const allowedActions = body.allowed_actions || ['view', 'download', 'print', 'revision', 'accept', 'sign']

    // 2. Fetch document
    const { data: doc, error: docErr } = await supabase
      .from('doc_documents')
      .select('id, document_number, active_access_id, current_version_id')
      .eq('id', id)
      .single()

    if (docErr || !doc || !doc.current_version_id) {
      return NextResponse.json(
        { error: { code: 'DOCUMENT_NOT_PUBLISHED', message: 'Document must have a published version before creating a replacement link.' } },
        { status: 400 }
      )
    }

    // 3. Revoke old active link if exists
    if (doc.active_access_id) {
      await supabase
        .from('doc_access_links')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', doc.active_access_id)
    }

    // 4. Generate high-entropy bearer token and store hash
    const rawToken = generateSecureBearerToken()
    const tokenHash = hashBearerToken(rawToken)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + expiresInDays)

    const { data: newLink, error: linkErr } = await supabase
      .from('doc_access_links')
      .insert({
        document_id: doc.id,
        token_hash: tokenHash,
        expires_at: expiresAt.toISOString(),
        otp_policy: otpPolicy,
        allowed_actions_json: allowedActions,
        created_by: user.id,
      })
      .select()
      .single()

    if (linkErr || !newLink) {
      return NextResponse.json(
        { error: { code: 'LINK_CREATION_FAILED', message: linkErr?.message || 'Failed to create link.' } },
        { status: 500 }
      )
    }

    // 5. Update document pointer
    await supabase
      .from('doc_documents')
      .update({
        active_access_id: newLink.id,
        expires_at: expiresAt.toISOString(),
        status: 'published',
        updated_at: new Date().toISOString(),
      })
      .eq('id', doc.id)

    // 6. Record audit log
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: doc.id,
      accessLinkId: newLink.id,
      eventType: 'public_link_created',
      actorType: 'staff',
      actorReference: user.id,
      metadata: { documentNumber: doc.document_number, reason: 'replacement_link' },
    })

    return NextResponse.json({
      success: true,
      rawToken,
      publicUrl: `/p/${rawToken}`,
    })
  } catch (err: any) {
    console.error('New link error:', err)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message || 'Internal server error.' } },
      { status: 500 }
    )
  }
}

