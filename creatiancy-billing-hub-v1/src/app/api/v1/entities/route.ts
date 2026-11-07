import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateInternalApiKey } from '@/lib/security/internal-auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/v1/entities
 * Returns authoritative legal business entities, default bank routing, and payment instructions.
 */
export async function GET(request: NextRequest) {
  const auth = validateInternalApiKey(request);
  if (!auth.valid) {
    return NextResponse.json(
      { success: false, error: auth.error || 'UNAUTHORIZED' },
      { status: 401 }
    );
  }

  try {
    const [entities, bankAccounts] = await Promise.all([
      db.getEntities(),
      db.getBankAccounts()
    ]);

    const formattedEntities = entities.map((ent) => {
      const isBd = ent.entity_code === 'CLTD';
      const entityBanks = bankAccounts.filter((b) => b.entity_id === ent.id && b.is_active !== false);

      return {
        id: ent.id,
        entity_code: ent.entity_code,
        legal_name: ent.legal_name,
        logo_url: ent.logo_url || '',
        registered_address: ent.registered_address || '',
        postal_code: ent.postal_code || '',
        registration_number: ent.registration_number || '',
        tax_id: ent.tax_id || '',
        email: ent.email || '',
        phone: ent.phone || '',
        website: ent.website || '',
        payment_instructions: ent.payment_instructions || '',
        bkash_merchant: ent.bkash_merchant || '',
        nagad_merchant: ent.nagad_merchant || '',
        default_currency: isBd ? 'BDT' : 'USD',
        supported_currencies: isBd ? ['BDT'] : ['USD'],
        default_vat_rate: Number(ent.default_vat_rate ?? (isBd ? 15 : 0)),
        corporate_tax_rate: Number(ent.corporate_tax_rate ?? (isBd ? 25 : 21)),
        bank_accounts: entityBanks.map((b) => ({
          id: b.id,
          bank_name: b.bank_name || '',
          account_holder: b.account_holder || '',
          account_number: b.account_number || '',
          branch: b.branch || '',
          routing_number: b.routing_number || '',
          swift_bic: b.swift_bic || '',
          bank_address: b.bank_address || '',
          is_active: b.is_active ?? true,
        }))
      };
    });

    return NextResponse.json({
      success: true,
      data: formattedEntities
    }, {
      headers: {
        'Cache-Control': 'no-store'
      }
    });

  } catch (err: any) {
    console.error('[API v1 Entities] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: err.message },
      { status: 500 }
    );
  }
}
