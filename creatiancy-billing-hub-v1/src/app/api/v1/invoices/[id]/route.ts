import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateInternalApiKey } from '@/lib/security/internal-auth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = validateInternalApiKey(request);
  if (!auth.valid) {
    return NextResponse.json(
      { success: false, error: auth.error || 'UNAUTHORIZED' },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'BAD_REQUEST', message: 'Invoice ID is required' },
        { status: 400 }
      );
    }

    const [invoice, items, payments, allClients, allEntities] = await Promise.all([
      db.getInvoiceById(id),
      db.getInvoiceItems(id),
      db.getPaymentsForInvoice(id),
      db.getClients(),
      db.getEntities()
    ]);

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'NOT_FOUND', message: 'Invoice not found' },
        { status: 404 }
      );
    }

    const client = invoice.client_id ? allClients.find(c => c.id === invoice.client_id) : undefined;
    const entity = invoice.entity_id ? allEntities.find(e => e.id === invoice.entity_id) : undefined;

    const data = {
      id: invoice.id,
      invoice_number: invoice.invoice_number || 'DRAFT',
      status: invoice.status?.toUpperCase() || 'DRAFT',
      currency: invoice.currency || 'BDT',
      subtotal: invoice.subtotal || 0,
      vat_total: invoice.vat_amount || 0,
      tax_total: invoice.expected_tds || 0,
      discount_total: invoice.discount_amount || 0,
      total_amount: invoice.total_payable || 0,
      paid_amount: invoice.amount_paid || 0,
      due_amount: invoice.amount_due || 0,
      issue_date: invoice.issue_date,
      due_date: invoice.due_date,
      created_at: (invoice as any).created_at || invoice.issue_date,
      notes: invoice.client_note || '',
      terms: invoice.terms_conditions || '',
      public_token: invoice.secure_token,
      client: client ? {
        id: client.id,
        name: client.contact_person || client.company_name,
        company_name: client.company_name,
        email: client.billing_email,
        phone: client.phone,
        address: client.billing_address
      } : undefined,
      entity: entity ? {
        id: entity.id,
        entity_code: entity.entity_code,
        legal_name: entity.legal_name,
        logo_url: entity.logo_url,
        registered_address: entity.registered_address,
        registration_number: entity.registration_number,
        tax_id: entity.tax_id,
        email: entity.email,
        phone: entity.phone,
        website: entity.website,
        payment_instructions: entity.payment_instructions,
        default_currency: entity.entity_code === 'CLLC' ? 'USD' : 'BDT',
        supported_currencies: entity.entity_code === 'CLLC' ? ['USD'] : ['BDT'],
        default_vat_rate: entity.default_vat_rate ?? (entity.entity_code === 'CLLC' ? 0 : 15),
        corporate_tax_rate: entity.corporate_tax_rate,
        bank_accounts: []
      } : undefined,
      items: items.map(item => ({
        id: item.id,
        invoice_id: item.invoice_id,
        description: item.description || item.service_name || '',
        quantity: item.quantity,
        unit_price: item.rate ?? 0,
        total: item.amount ?? 0,
        sort_order: item.sort_order
      })),
      payments: payments.map(pay => ({
        id: pay.id,
        invoice_id: pay.invoice_id,
        amount: pay.amount,
        payment_method: pay.payment_method,
        transaction_reference: pay.transaction_reference,
        payment_date: pay.payment_date,
        notes: pay.note || ''
      }))
    };

    return NextResponse.json({
      success: true,
      data
    }, {
      headers: {
        'Cache-Control': 'no-store'
      }
    });

  } catch (err: any) {
    console.error('[API v1 Invoice Details] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: err.message },
      { status: 500 }
    );
  }
}
