export interface BillingHubMetricsGroup {
  total_invoiced: number;
  total_paid: number;
  total_outstanding: number;
  total_overdue: number;
  invoice_count: number;
}

export interface BillingHubMetrics {
  bdt: BillingHubMetricsGroup;
  usd: BillingHubMetricsGroup;
}

export interface BillingHubClient {
  id: string;
  name: string;
  email: string;
  company_name?: string;
  phone?: string;
  address?: string;
}

export interface BillingHubBankAccount {
  id: string;
  bank_name: string;
  account_holder: string;
  account_number: string;
  branch?: string;
  routing_number?: string;
  swift_bic?: string;
  bank_address?: string;
  is_active?: boolean;
}

export interface BillingHubEntity {
  id: string;
  entity_code: 'CLTD' | 'CLLC';
  legal_name: string;
  logo_url?: string;
  registered_address?: string;
  postal_code?: string;
  registration_number?: string;
  tax_id?: string;
  email?: string;
  phone?: string;
  website?: string;
  payment_instructions?: string;
  bkash_merchant?: string;
  nagad_merchant?: string;
  default_currency: 'BDT' | 'USD';
  supported_currencies: ('BDT' | 'USD')[];
  default_vat_rate: number;
  corporate_tax_rate: number;
  bank_accounts: BillingHubBankAccount[];
}

export interface BillingHubInvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  sort_order: number;
}

export interface BillingHubPayment {
  id: string;
  invoice_id: string;
  amount: number;
  payment_method: string;
  transaction_reference?: string;
  payment_date: string;
  notes?: string;
}

export interface BillingHubInvoiceListItem {
  id: string;
  invoice_number: string;
  status: 'DRAFT' | 'APPROVED' | 'SENT' | 'VIEWED' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'VOID';
  currency: 'BDT' | 'USD';
  subtotal: number;
  vat_total: number;
  tax_total: number;
  discount_total: number;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
  issue_date: string;
  due_date: string;
  created_at: string;
  client?: BillingHubClient;
  entity?: BillingHubEntity;
}

export interface BillingHubInvoiceDetail extends BillingHubInvoiceListItem {
  notes?: string;
  terms?: string;
  public_token?: string;
  items: BillingHubInvoiceItem[];
  payments: BillingHubPayment[];
}

export interface FetchInvoicesOptions {
  page?: number;
  limit?: number;
  status?: string;
  currency?: string;
  entity?: string;
  search?: string;
}

export interface InvoiceListResponse {
  success: boolean;
  metrics: BillingHubMetrics;
  pagination: {
    page: number;
    limit: number;
    total_count: number;
    total_pages: number;
  };
  data: BillingHubInvoiceListItem[];
}

export interface InvoiceDetailResponse {
  success: boolean;
  data: BillingHubInvoiceDetail;
}

export interface EntityListResponse {
  success: boolean;
  data: BillingHubEntity[];
}

const BILLING_HUB_URL = process.env.BILLING_HUB_URL || 'http://localhost:3002';
const INTERNAL_API_KEY = process.env.BILLING_HUB_INTERNAL_API_KEY || '763a0298d7ee3ff7a6ea9505047e999bbc78b5562a9ee710c9c238e1d45ab7c5';

/**
 * Fetch authoritative legal business entities and supported currencies from Billing Hub.
 */
export async function fetchBillingHubEntities(): Promise<EntityListResponse> {
  const url = `${BILLING_HUB_URL}/api/v1/entities`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${INTERNAL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      next: { revalidate: 0 },
      cache: 'no-store'
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Billing Hub entities responded with ${res.status}: ${errText}`);
    }

    return await res.json();
  } catch (err: any) {
    console.error('[BillingHubClient] Failed to fetch entities:', err);
    // Return fallback authoritative entities if server offline
    return {
      success: true,
      data: [
        {
          id: 'cltd-default',
          entity_code: 'CLTD',
          legal_name: 'Creatiancy Limited',
          registered_address: 'House 12, Road 4, Banani, Dhaka 1213, Bangladesh',
          registration_number: 'TRAD/DSCC/000000/2026',
          tax_id: 'BIN: 000-000-000-0000',
          email: 'contact@creatiancy.com',
          phone: '+880 1700 000000',
          website: 'https://creatiancy.com',
          default_currency: 'BDT',
          supported_currencies: ['BDT'],
          default_vat_rate: 15,
          corporate_tax_rate: 30,
          bank_accounts: []
        },
        {
          id: 'cllc-default',
          entity_code: 'CLLC',
          legal_name: 'Creatiancy LLC',
          registered_address: '16192 Coastal Highway, Lewes, DE 19958, United States',
          registration_number: 'State of Formation: Delaware',
          tax_id: 'EIN: 00-0000000',
          email: 'intl@creatiancy.com',
          phone: '+1 302 000 0000',
          website: 'https://creatiancy.com',
          default_currency: 'USD',
          supported_currencies: ['USD'],
          default_vat_rate: 0,
          corporate_tax_rate: 0,
          bank_accounts: []
        }
      ]
    };
  }
}

/**
 * Server-to-server client to securely fetch authoritative invoice records from Billing Hub.
 */
export async function fetchBillingHubInvoices(options: FetchInvoicesOptions = {}): Promise<InvoiceListResponse> {
  const {
    page = 1,
    limit = 25,
    status = 'all',
    currency = 'all',
    entity = 'all',
    search = ''
  } = options;

  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    status,
    currency,
    entity,
    search
  });

  const url = `${BILLING_HUB_URL}/api/v1/invoices?${params.toString()}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${INTERNAL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      next: { revalidate: 0 },
      cache: 'no-store'
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Billing Hub responded with ${res.status}: ${errText}`);
    }

    return await res.json();
  } catch (err: any) {
    console.error('[BillingHubClient] Failed to fetch invoices:', err);
    throw err;
  }
}

/**
 * Fetch authoritative single invoice details with line items and payment records.
 */
export async function fetchBillingHubInvoiceById(id: string): Promise<InvoiceDetailResponse> {
  const url = `${BILLING_HUB_URL}/api/v1/invoices/${encodeURIComponent(id)}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${INTERNAL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      next: { revalidate: 0 },
      cache: 'no-store'
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Billing Hub responded with ${res.status}: ${errText}`);
    }

    return await res.json();
  } catch (err: any) {
    console.error(`[BillingHubClient] Failed to fetch invoice ${id}:`, err);
    throw err;
  }
}
