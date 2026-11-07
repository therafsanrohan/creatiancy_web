import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { publicSignatureSubmissionSchema } from '@/services/validation'
import { hashBearerToken, hashClientIp } from '@/services/security'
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

    // 2. Validate signature input
    const validated = publicSignatureSubmissionSchema.safeParse(body)
    if (!validated.success) {
      const err = validated.error as any
      return NextResponse.json(
        { error: { code: 'VALIDATION_FAILED', message: err.issues?.[0]?.message || 'Validation failed' } },
        { status: 400 }
      )
    }

    const { data: sigData } = validated

    // 3. Check for duplicate submission using idempotency_key
    const { data: existingSig } = await supabase
      .from('doc_signatures')
      .select('id, signed_at')
      .eq('idempotency_key', sigData.idempotency_key)
      .single()

    if (existingSig) {
      return NextResponse.json({
        success: true,
        alreadyProcessed: true,
        signatureId: existingSig.id,
      })
    }

    // 4. Capture Client IP & Audit details
    const forwarded = request.headers.get('x-forwarded-for')
    const clientIp = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1'
    const userAgent = request.headers.get('user-agent') || 'Unknown'

    // 5. Insert approval statement consent
    const { data: approval, error: appErr } = await supabase
      .from('doc_approvals')
      .insert({
        document_id: link.document_id,
        document_version_id: sigData.document_version_id,
        decision: 'accepted',
        signer_name: sigData.signer_name,
        signer_email: sigData.signer_email || null,
        designation: sigData.designation,
        consent_text_snapshot: 'I confirm that I am an authorized representative. I agree to the terms and scope.',
        idempotency_key: `app-${sigData.idempotency_key}`,
      })
      .select()
      .single()

    // 6. Insert immutable signature evidence
    const { data: signature, error: sigErr } = await supabase
      .from('doc_signatures')
      .insert({
        document_id: link.document_id,
        document_version_id: sigData.document_version_id,
        approval_id: approval?.id || null,
        signer_name: sigData.signer_name,
        designation: sigData.designation,
        signer_email: sigData.signer_email || null,
        signature_type: sigData.signature_type,
        signature_data_payload: sigData.signature_data_payload,
        consent_text_snapshot: 'Authorized Acceptance and Digital Signature',
        verification_method: 'link_bearer',
        audit_metadata_json: {
          userAgent,
          ipHash: hashClientIp(clientIp),
          submittedAt: new Date().toISOString(),
        },
        idempotency_key: sigData.idempotency_key,
      })
      .select()
      .single()

    if (sigErr || !signature) {
      return NextResponse.json(
        { error: { code: 'SIGNATURE_FAILED', message: sigErr?.message || 'Failed to record signature.' } },
        { status: 500 }
      )
    }

    // 7. Update document status to 'signed'
    await supabase
      .from('doc_documents')
      .update({
        status: 'signed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', link.document_id)

    // 8. Record audit timeline events
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: link.document_id,
      versionId: sigData.document_version_id,
      accessLinkId: link.id,
      eventType: 'signature_submitted',
      actorType: 'client',
      actorReference: `${sigData.signer_name} (${sigData.designation})`,
      clientIp,
      userAgent,
      metadata: { signatureId: signature.id, type: sigData.signature_type },
    })

    return NextResponse.json({
      success: true,
      signature: {
        id: signature.id,
        signedAt: signature.signed_at,
        signerName: signature.signer_name,
        designation: signature.designation,
      },
    })
  } catch (err: any) {
    console.error('Signing error:', err)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message || 'Internal server error.' } },
      { status: 500 }
    )
  }
}
