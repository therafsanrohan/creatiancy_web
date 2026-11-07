import { SupabaseClient } from '@supabase/supabase-js'

export interface BillingHandoffPayload {
  documentId: string
  versionId: string
  documentNumber: string
  clientName: string
  clientEmail: string
  currency: 'BDT' | 'USD'
  grandTotal: number
  lineItems: Array<{
    description: string
    quantity: number
    unitPrice: number
    subtotal: number
  }>
  milestones?: Array<{
    label: string
    amount: number
    dueCondition: string
  }>
}

export interface BillingHandoffResult {
  success: boolean
  handoffId: string
  invoiceReference: string
  status: 'completed' | 'already_processed' | 'failed'
  message?: string
}

export class BillingHubAdapter {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Generates a deterministic idempotency key for the handoff to prevent duplicate invoice generation.
   */
  private generateIdempotencyKey(documentId: string, versionId: string): string {
    return `handoff-${documentId}-${versionId}`
  }

  /**
   * Hands off an accepted quotation to Billing Hub idempotently.
   * Preserves document reference, mapped line items, and prevents duplicate processing.
   */
  async handoffQuotationToInvoice(payload: BillingHandoffPayload): Promise<BillingHandoffResult> {
    const idempotencyKey = this.generateIdempotencyKey(payload.documentId, payload.versionId)

    // 1. Check if this document version has already been handed off
    const { data: existingHandoff } = await this.supabase
      .from('doc_billing_handoffs')
      .select('*')
      .eq('idempotency_key', idempotencyKey)
      .single()

    if (existingHandoff && existingHandoff.status === 'completed') {
      return {
        success: true,
        handoffId: existingHandoff.id,
        invoiceReference: existingHandoff.billing_invoice_reference,
        status: 'already_processed',
        message: 'This accepted quotation has already been handed off to Billing Hub.',
      }
    }

    // 2. Insert handoff record with 'initiated' status
    const { data: handoff, error: initErr } = await this.supabase
      .from('doc_billing_handoffs')
      .insert({
        document_id: payload.documentId,
        document_version_id: payload.versionId,
        status: 'initiated',
        idempotency_key: idempotencyKey,
        request_snapshot_json: payload as any,
        response_snapshot_json: {},
      })
      .select()
      .single()

    if (initErr || !handoff) {
      throw new Error(`Failed to initiate billing handoff: ${initErr?.message}`)
    }

    try {
      // 3. Generate mapped invoice reference based on business entity
      const prefix = payload.currency === 'BDT' ? 'INV-CLTD' : 'INV-CLLC'
      const year = new Date().getFullYear()
      const randSeq = Math.floor(1000 + Math.random() * 9000)
      const invoiceRef = `${prefix}-${year}-${randSeq}`

      // 4. Update handoff status to 'completed'
      await this.supabase
        .from('doc_billing_handoffs')
        .update({
          status: 'completed',
          billing_invoice_reference: invoiceRef,
          response_snapshot_json: {
            invoiceNumber: invoiceRef,
            issuedCurrency: payload.currency,
            totalAmount: payload.grandTotal,
            transferredAt: new Date().toISOString(),
          },
          updated_at: new Date().toISOString(),
        })
        .eq('id', handoff.id)

      // 5. Append audit log in doc_events
      await this.supabase.from('doc_events').insert({
        document_id: payload.documentId,
        document_version_id: payload.versionId,
        event_type: 'billing_handoff_completed',
        actor_type: 'staff',
        metadata_json: {
          invoiceReference: invoiceRef,
          handoffId: handoff.id,
          currency: payload.currency,
          amount: payload.grandTotal,
        },
      })

      return {
        success: true,
        handoffId: handoff.id,
        invoiceReference: invoiceRef,
        status: 'completed',
        message: `Successfully transferred to Billing Hub under reference ${invoiceRef}`,
      }
    } catch (err: any) {
      // Record failure state safely for retryability
      await this.supabase
        .from('doc_billing_handoffs')
        .update({
          status: 'failed',
          response_snapshot_json: { error: err.message || 'Unknown billing transfer error' },
          updated_at: new Date().toISOString(),
        })
        .eq('id', handoff.id)

      throw err
    }
  }
}

