import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateInternalApiKey } from '@/lib/security/internal-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const auth = validateInternalApiKey(request);
  if (!auth.valid) {
    return NextResponse.json(
      { success: false, error: auth.error || 'UNAUTHORIZED' },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '25', 10)));
    const status = searchParams.get('status') || 'all';
    const currency = searchParams.get('currency') || 'all';
    const entity = searchParams.get('entity') || 'all';
    const search = searchParams.get('search')?.trim() || '';

    // 1. Fetch all clients and entities for relationship lookups
    const [allClients, allEntities] = await Promise.all([
      db.getClients(),
      db.getEntities()
    ]);

    const clientMap = new Map(allClients.map(c => [c.id, c]));
    const entityMap = new Map(allEntities.map(e => [e.id, e]));

    // Match entityId if entity code was provided (e.g., 'CLTD' or 'CLLC')
    let entityId = 'all';
    if (entity !== 'all') {
      const match = allEntities.find(e => e.entity_code?.toUpperCase() === entity.toUpperCase());
      if (match) entityId = match.id;
    }

    // 2. Compute aggregated metrics across all active invoices using db engine
    const allInvoices = await db.getInvoices();
    const metrics = {
      bdt: {
        total_invoiced: 0,
        total_paid: 0,
        total_outstanding: 0,
        total_overdue: 0,
        invoice_count: 0
      },
      usd: {
        total_invoiced: 0,
        total_paid: 0,
        total_outstanding: 0,
        total_overdue: 0,
        invoice_count: 0
      }
    };

    for (const inv of allInvoices) {
      if (inv.status === 'void' || inv.archived_at) continue;
      const cur = (inv.currency || 'BDT').toUpperCase() === 'USD' ? 'usd' : 'bdt';
      metrics[cur].invoice_count += 1;
      metrics[cur].total_invoiced += Number(inv.total_payable || 0);
      metrics[cur].total_paid += Number(inv.amount_paid || 0);
      metrics[cur].total_outstanding += Number(inv.amount_due || 0);
      if (inv.status?.toUpperCase() === 'OVERDUE') {
        metrics[cur].total_overdue += Number(inv.amount_due || 0);
      }
    }

    // 3. Paginated invoices from authoritative db engine
    const paginatedRes = await db.getInvoicesPaginated({
      page,
      limit,
      status: status.toLowerCase(),
      currency: currency !== 'all' ? currency.toUpperCase() : 'all',
      entityId,
      search,
      preset: status.toLowerCase() === 'void' ? 'void' : 'active'
    });

    const transformedData = paginatedRes.invoices.map(inv => {
      const client = inv.client_id ? clientMap.get(inv.client_id) : undefined;
      const ent = inv.entity_id ? entityMap.get(inv.entity_id) : undefined;

      return {
        id: inv.id,
        invoice_number: inv.invoice_number || 'DRAFT',
        status: inv.status?.toUpperCase() || 'DRAFT',
        currency: inv.currency || 'BDT',
        subtotal: inv.subtotal || 0,
        vat_total: inv.vat_amount || 0,
        tax_total: inv.expected_tds || 0,
        discount_total: inv.discount_amount || 0,
        total_amount: inv.total_payable || 0,
        paid_amount: inv.amount_paid || 0,
        due_amount: inv.amount_due || 0,
        issue_date: inv.issue_date,
        due_date: inv.due_date,
        created_at: (inv as any).created_at || inv.issue_date,
        client: client ? {
          id: client.id,
          company_name: client.company_name,
          contact_person: client.contact_person,
          billing_email: client.billing_email,
          phone: client.phone,
          billing_address: client.billing_address
        } : undefined,
        entity: ent ? {
          id: ent.id,
          entity_code: ent.entity_code,
          legal_name: ent.legal_name
        } : undefined
      };
    });

    return NextResponse.json({
      success: true,
      metrics,
      pagination: {
        page: paginatedRes.page,
        limit,
        total_count: paginatedRes.total,
        total_pages: paginatedRes.totalPages
      },
      data: transformedData
    }, {
      headers: {
        'Cache-Control': 'no-store'
      }
    });

  } catch (err: any) {
    console.error('[API v1 Invoices] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: err.message },
      { status: 500 }
    );
  }
}
