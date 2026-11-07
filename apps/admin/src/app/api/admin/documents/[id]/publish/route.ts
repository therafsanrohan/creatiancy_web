import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { DocumentService } from '@/services/documents'
import { publishDocumentSchema } from '@/services/validation'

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
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to publish documents.' } },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const validated = publishDocumentSchema.safeParse({
      document_id: id,
      expires_in_days: body.expires_in_days || 30,
      otp_policy: body.otp_policy || 'none',
      allowed_actions: body.allowed_actions || ['view', 'download', 'print', 'revision', 'accept', 'sign'],
    })

    if (!validated.success) {
      const err = validated.error as any
      return NextResponse.json(
        { error: { code: 'VALIDATION_FAILED', message: err.issues?.[0]?.message || 'Validation failed' } },
        { status: 400 }
      )
    }

    // 2. Publish document via core service layer
    const docService = new DocumentService(supabase)
    const result = await docService.publishDocument({
      documentId: id,
      expiresInDays: validated.data.expires_in_days,
      otpPolicy: validated.data.otp_policy,
      allowedActions: validated.data.allowed_actions,
      userId: user.id,
    })

    return NextResponse.json({
      success: true,
      rawToken: result.rawToken,
      publicUrl: result.publicUrl,
      versionNumber: result.versionNumber,
    })
  } catch (error: any) {
    console.error('Publishing error:', error)
    return NextResponse.json(
      { error: { code: 'PUBLISH_FAILED', message: error.message || 'Failed to publish document.' } },
      { status: 500 }
    )
  }
}
