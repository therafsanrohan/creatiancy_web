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
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to duplicate documents.' } },
        { status: 401 }
      )
    }

    // 2. Fetch original document
    const { data: original, error: origErr } = await supabase
      .from('doc_documents')
      .select('*, profile:doc_business_profiles(profile_key)')
      .eq('id', id)
      .single()

    if (origErr || !original) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Document not found.' } },
        { status: 404 }
      )
    }

    // 3. Generate new sequential document number
    const docService = new DocumentService(supabase)
    const profileKey = (original.profile?.profile_key || (original.currency_code === 'BDT' ? 'bd' : 'international')) as 'bd' | 'international'
    const newDocNumber = await docService.generateDocumentNumber(profileKey, original.document_type)

    // 4. Create new cloned draft document
    const { data: newDoc, error: insertErr } = await supabase
      .from('doc_documents')
      .insert({
        business_profile_id: original.business_profile_id,
        client_id: original.client_id,
        document_number: newDocNumber,
        document_type: original.document_type,
        title: `${original.title} (Copy)`,
        project_name: original.project_name,
        currency_code: original.currency_code,
        status: 'draft',
        content_json: original.content_json || { sections: [] },
        is_archived: false,
        created_by: user.id,
      })
      .select()
      .single()

    if (insertErr || !newDoc) {
      return NextResponse.json(
        { error: { code: 'CLONE_FAILED', message: insertErr?.message || 'Failed to clone document.' } },
        { status: 500 }
      )
    }

    // 5. Duplicate line items if present
    const { data: lineItems } = await supabase
      .from('doc_line_items')
      .select('*')
      .eq('document_id', id)
      .order('sort_order', { ascending: true })

    if (lineItems && lineItems.length > 0) {
      const clonedItems = lineItems.map((item: any) => ({
        document_id: newDoc.id,
        service_id: item.service_id,
        description: item.description,
        unit: item.unit,
        quantity: item.quantity,
        unit_price: item.unit_price,
        discount_type: item.discount_type,
        discount_value: item.discount_value,
        tax_rate: item.tax_rate,
        line_subtotal: item.line_subtotal,
        sort_order: item.sort_order,
      }))
      await supabase.from('doc_line_items').insert(clonedItems)
    }

    // 6. Duplicate payment milestones if present
    const { data: milestones } = await supabase
      .from('doc_payment_milestones')
      .select('*')
      .eq('document_id', id)
      .order('sort_order', { ascending: true })

    if (milestones && milestones.length > 0) {
      const clonedMilestones = milestones.map((m: any) => ({
        document_id: newDoc.id,
        label: m.label,
        percentage: m.percentage,
        amount: m.amount,
        due_condition: m.due_condition,
        sort_order: m.sort_order,
      }))
      await supabase.from('doc_payment_milestones').insert(clonedMilestones)
    }

    // 7. Record event
    await docService.recordEvent({
      documentId: newDoc.id,
      eventType: 'document_duplicated',
      actorType: 'staff',
      actorReference: user.id,
      metadata: { originalId: id, originalNumber: original.document_number, newNumber: newDocNumber },
    })

    return NextResponse.json({ success: true, document: newDoc })
  } catch (err: any) {
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: err.message } },
      { status: 500 }
    )
  }
}

