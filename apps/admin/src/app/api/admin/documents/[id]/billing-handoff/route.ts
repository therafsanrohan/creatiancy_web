import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { BillingHubAdapter } from '@/services/billing-handoff'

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
        { error: { code: 'UNAUTHORIZED', message: 'You must be logged in to initiate billing handoffs.' } },
        { status: 401 }
      )
    }

    // 2. Fetch document with current version & client
    const { data: doc, error: docErr } = await supabase
      .from('doc_documents')
      .select(`
        *,
        client:doc_clients(*),
        current_version:doc_versions(*)
      `)
      .eq('id', id)
      .single()

    if (docErr || !doc) {
      return NextResponse.json(
        { error: { code: 'DOCUMENT_NOT_FOUND', message: 'Document not found.' } },
        { status: 404 }
      )
    }

    // 3. Validation: Document must be accepted or signed quotation
    if (doc.status !== 'accepted' && doc.status !== 'signed') {
      return NextResponse.json(
        { error: { code: 'NOT_ACCEPTED', message: 'Only accepted or signed documents can be converted to an invoice.' } },
        { status: 400 }
      )
    }

    const version = Array.isArray(doc.current_version) ? doc.current_version[0] : doc.current_version
    const client = Array.isArray(doc.client) ? doc.client[0] : doc.client
    const content = version?.content_json as any

    if (!version) {
      return NextResponse.json(
        { error: { code: 'NO_VERSION', message: 'Active version snapshot not found.' } },
        { status: 400 }
      )
    }

    // 4. Execute handoff via BillingHubAdapter
    const adapter = new BillingHubAdapter(supabase)
    const result = await adapter.handoffQuotationToInvoice({
      documentId: doc.id,
      versionId: version.id,
      documentNumber: doc.document_number,
      clientName: client?.company_name || 'Client',
      clientEmail: client?.email || '',
      currency: doc.currency_code,
      grandTotal: content?.pricingTotals?.grandTotal || 0,
      lineItems: content?.lineItems || [],
      milestones: content?.milestones || [],
    })

    return NextResponse.json(result)
  } catch (err: any) {
    console.error('Billing handoff error:', err)
    return NextResponse.json(
      { error: { code: 'HANDOFF_FAILED', message: err.message || 'Billing handoff failed.' } },
      { status: 500 }
    )
  }
}

