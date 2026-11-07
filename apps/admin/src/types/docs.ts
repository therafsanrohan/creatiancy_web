/**
 * Creatiancy Docs - TypeScript Domain Models & Types
 * Complete type specifications matching the database schema and blueprint.
 */

export type DocumentType = 'proposal' | 'quotation' | 'nda' | 'agreement';

export type DocumentStatus = 
  | 'draft'
  | 'published'
  | 'viewed'
  | 'revision_requested'
  | 'accepted'
  | 'signed'
  | 'declined'
  | 'expired'
  | 'revoked'
  | 'superseded';

export type BusinessProfileKey = 'bd' | 'international';
export type CurrencyCode = 'BDT' | 'USD';
export type OtpPolicy = 'none' | 'optional' | 'mandatory';
export type ClientAction = 'view' | 'download' | 'print' | 'revision' | 'accept' | 'sign' | 'decline';

export interface BusinessProfile {
  id: string;
  profile_key: BusinessProfileKey;
  legal_entity_name: string;
  display_name: string;
  currency_code: CurrencyCode;
  country_code: string;
  address_json: {
    street?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country: string;
  };
  contact_json: {
    email: string;
    phone?: string;
    website?: string;
  };
  registration_details_json: Record<string, string>;
  tax_config_json: {
    default_tax_rate?: number;
    tax_name?: string;
    is_tax_inclusive?: boolean;
  };
  payment_instructions_json: Record<string, string>;
  letterhead_template_id?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DocClient {
  id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone?: string;
  address_json: {
    street?: string;
    city?: string;
    country: string;
  };
  country_code: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentSection {
  id: string;
  type: 'rich_text' | 'scope_list' | 'pricing_table' | 'payment_milestones' | 'terms_conditions' | 'signature_block';
  title: string;
  content?: string;
  items?: Array<Record<string, unknown>>;
  order: number;
}

export interface DocumentLineItem {
  id?: string;
  document_id?: string;
  service_id?: string;
  description: string;
  unit: string;
  quantity: number;
  unit_price: number;
  discount_type?: 'percentage' | 'fixed';
  discount_value?: number;
  tax_rate?: number;
  line_subtotal: number;
  sort_order: number;
}

export interface DocumentPaymentMilestone {
  id?: string;
  document_id?: string;
  label: string;
  percentage?: number;
  amount: number;
  due_condition: string;
  sort_order: number;
}

export interface DocumentContent {
  schemaVersion: number;
  documentType: DocumentType;
  locale: string;
  title: string;
  projectName: string;
  summary?: string;
  sections: DocumentSection[];
  lineItems?: DocumentLineItem[];
  milestones?: DocumentPaymentMilestone[];
  pricingTotals?: {
    subtotal: number;
    discountTotal: number;
    taxTotal: number;
    grandTotal: number;
    currency: CurrencyCode;
  };
}

export interface DocumentRecord {
  id: string;
  business_profile_id: string;
  client_id: string;
  document_number: string;
  document_type: DocumentType;
  title: string;
  project_name: string;
  currency_code: CurrencyCode;
  status: DocumentStatus;
  current_version_id?: string;
  active_access_id?: string;
  created_by?: string;
  published_at?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
  // Joined fields
  client?: DocClient;
  business_profile?: BusinessProfile;
  current_version?: DocumentVersion;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  content_json: DocumentContent;
  client_snapshot_json: Partial<DocClient>;
  business_profile_snapshot_json: Partial<BusinessProfile>;
  pricing_snapshot_json: Record<string, unknown>;
  actions_snapshot_json: ClientAction[];
  letterhead_snapshot_json: Record<string, unknown>;
  document_hash: string;
  published_at: string;
  created_by?: string;
}

export interface DocumentAccessLink {
  id: string;
  document_id: string;
  token_hash: string;
  expires_at?: string;
  revoked_at?: string;
  otp_policy: OtpPolicy;
  allowed_actions_json: ClientAction[];
  created_by?: string;
  created_at: string;
}

export interface DocumentEvent {
  id: string;
  document_id: string;
  document_version_id?: string;
  access_link_id?: string;
  event_type: string;
  actor_type: 'staff' | 'client' | 'system';
  actor_reference?: string;
  ip_hash?: string;
  user_agent_category?: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

export interface DocumentSignature {
  id: string;
  document_id: string;
  document_version_id: string;
  approval_id?: string;
  signer_name: string;
  designation: string;
  signer_email?: string;
  signature_type: 'drawn' | 'typed';
  signature_data_payload: string;
  signature_storage_path?: string;
  consent_text_snapshot: string;
  verification_method: 'link_bearer' | 'email_otp';
  audit_metadata_json: Record<string, unknown>;
  idempotency_key: string;
  signed_at: string;
}

export interface DocumentRevisionRequest {
  id: string;
  document_id: string;
  document_version_id: string;
  message: string;
  client_name?: string;
  client_email?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
  resolved_at?: string;
  resolved_by?: string;
}

export interface ServiceCatalogItem {
  id: string;
  service_code: string;
  name: string;
  category?: string;
  description: string;
  unit: string;
  default_bdt_rate: number;
  default_usd_rate: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

