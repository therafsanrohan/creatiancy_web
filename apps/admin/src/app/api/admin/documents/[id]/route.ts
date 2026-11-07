import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { DocumentService } from '@/services/documents'

// GET /api/admin/documents/:id -> Read document
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, { status: 401 })
    }

    const { data: doc, error } = await supabase
      .from('doc_documents')
      .select('*, client:doc_clients(*), profile:doc_business_profiles(*), line_items:doc_line_items(*), milestones:doc_payment_milestones(*)')
      .eq('id', id)
      .single()

    if (error || !doc) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Document not found' } }, { status: 404 })
    }

    return NextResponse.json({ document: doc })
  } catch (err: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: err.message } }, { status: 500 })
  }
}

// PATCH /api/admin/documents/:id -> Update draft document
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, { status: 401 })
    }

    const { data: existingDoc } = await supabase
      .from('doc_documents')
      .select('status')
      .eq('id', id)
      .single()

    if (!existingDoc) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Document not found' } }, { status: 404 })
    }

    // Only drafts can be modified
    if (existingDoc.status !== 'draft') {
      return NextResponse.json(
        { error: { code: 'LOCKED_DOCUMENT', message: 'Published or signed documents cannot be modified directly.' } },
        { status: 400 }
      )
    }

    const body = await request.json()

    // 1. Update primary document fields and content_json
    const { data: updatedDoc, error: updateErr } = await supabase
      .from('doc_documents')
      .update({
        title: body.title,
        project_name: body.project_name,
        client_id: body.client_id,
        business_profile_id: body.business_profile_id,
        currency_code: body.currency_code,
        content_json: {
          sections: body.sections || [],
          notes: body.notes || '',
          terms: body.terms || '',
        },
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single()

    if (updateErr) {
      return NextResponse.json({ error: { code: 'UPDATE_FAILED', message: updateErr.message } }, { status: 500 })
    }

    // 2. Replace line items if provided
    if (body.line_items) {
      await supabase.from('doc_line_items').delete().eq('document_id', id)
      if (body.line_items.length > 0) {
        const itemsToInsert = body.line_items.map((item: any, idx: number) => ({
          document_id: id,
          service_id: item.service_id || null,
          description: item.description,
          unit: item.unit || 'unit',
          quantity: item.quantity,
          unit_price: item.unit_price,
          discount_type: item.discount_type || null,
          discount_value: item.discount_value || 0,
          tax_rate: item.tax_rate || 0,
          line_subtotal: item.quantity * item.unit_price,
          sort_order: idx + 1,
        }))
        await supabase.from('doc_line_items').insert(itemsToInsert)
      }
    }

    // 3. Replace payment milestones if provided
    if (body.payment_milestones) {
      await supabase.from('doc_payment_milestones').delete().eq('document_id', id)
      if (body.payment_milestones.length > 0) {
        const milestonesToInsert = body.payment_milestones.map((m: any, idx: number) => ({
          document_id: id,
          label: m.label,
          percentage: m.percentage || null,
          amount: m.amount,
          due_condition: m.due_condition,
          sort_order: idx + 1,
        }))
        await supabase.from('doc_payment_milestones').insert(milestonesToInsert)
      }
    }

    // 4. Record update audit event
    const docService = new DocumentService(supabase)
    await docService.recordEvent({
      documentId: id,
      eventType: 'document_updated',
      actorType: 'staff',
      actorReference: user.id,
      metadata: { title: body.title },
    })

    return NextResponse.json({ success: true, document: updatedDoc })
  } catch (err: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: err.message } }, { status: 500 })
  }
}

