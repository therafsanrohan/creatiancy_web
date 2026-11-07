import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createDraftDocumentSchema } from '@/services/validation'
import { DocumentService } from '@/services/documents'
import { calculateDocumentPricing } from '@/services/pricing'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    // 1. Verify staff authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to create documents.' } },
        { status: 401 }
      )
    }

    const body = await request.json()

    // 2. Resolve client (existing or new)
    let clientId = body.client_id
    if (body.is_new_client && body.new_client) {
      const { data: newClient, error: clientErr } = await supabase
        .from('doc_clients')
        .insert({
          company_name: body.new_client.company_name,
          contact_name: body.new_client.contact_name,
          email: body.new_client.email,
          country_code: body.business_profile_key === 'bd' ? 'BD' : 'US',
          created_by: user.id,
        })
        .select()
        .single()

      if (clientErr || !newClient) {
        return NextResponse.json(
          { error: { code: 'CLIENT_CREATION_FAILED', message: clientErr?.message || 'Failed to create client.' } },
          { status: 400 }
        )
      }
      clientId = newClient.id
    }

    if (!clientId) {
      return NextResponse.json(
        { error: { code: 'INVALID_CLIENT', message: 'Client is required.' } },
        { status: 400 }
      )
    }

    // 3. Generate sequential document number (e.g. BD-QT-2026-0001)
    const docService = new DocumentService(supabase)
    const documentNumber = await docService.generateDocumentNumber(
      body.business_profile_key,
      body.document_type
    )

    // 4. Insert draft document with complete content_json
    const { data: doc, error: docErr } = await supabase
      .from('doc_documents')
      .insert({
        business_profile_id: body.business_profile_id,
        client_id: clientId,
        document_number: documentNumber,
        document_type: body.document_type,
        title: body.title,
        project_name: body.project_name,
        currency_code: body.currency_code,
        status: 'draft',
        content_json: {
          sections: body.sections || [],
          notes: body.notes || '',
          terms: body.terms || '',
        },
        is_archived: false,
        created_by: user.id,
      })
      .select()
      .single()

    if (docErr || !doc) {
      return NextResponse.json(
        { error: { code: 'DOCUMENT_CREATION_FAILED', message: docErr?.message || 'Failed to create draft.' } },
        { status: 500 }
      )
    }

    // 5. Insert line items if present
    if (body.line_items && body.line_items.length > 0) {
      const lineItemsToInsert = body.line_items.map((item: any, idx: number) => ({
        document_id: doc.id,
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

      await supabase.from('doc_line_items').insert(lineItemsToInsert)
    }

    // 6. Insert payment milestones if present
    if (body.payment_milestones && body.payment_milestones.length > 0) {
      const milestonesToInsert = body.payment_milestones.map((m: any, idx: number) => ({
        document_id: doc.id,
        label: m.label,
        percentage: m.percentage || null,
        amount: m.amount,
        due_condition: m.due_condition,
        sort_order: idx + 1,
      }))

      await supabase.from('doc_payment_milestones').insert(milestonesToInsert)
    }

    // 7. Record document_created event
    await docService.recordEvent({
      documentId: doc.id,
      eventType: 'document_created',
      actorType: 'staff',
      actorReference: user.id,
      metadata: { documentNumber, type: body.document_type, title: body.title },
    })

    return NextResponse.json({ success: true, document: doc }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating document:', error)
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: error.message || 'Internal server error.' } },
      { status: 500 }
    )
  }
}

