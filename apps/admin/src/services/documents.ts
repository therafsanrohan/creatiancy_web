/**
 * Creatiancy Docs - Core Document Service Layer
 * Orchestrates document lifecycle, draft persistence, immutable publishing,
 * token generation, public verification, and audit event recording.
 */

import { SupabaseClient } from '@supabase/supabase-js';
import { 
  DocumentRecord, 
  DocumentStatus, 
  DocumentContent, 
  ClientAction, 
  OtpPolicy 
} from '@/types/docs';
import { 
  generateSecureBearerToken, 
  hashBearerToken, 
  computeDocumentContentHash, 
  hashClientIp 
} from './security';
import { calculateDocumentPricing } from './pricing';
import { fetchBillingHubEntities } from './billing-hub-client';

export class DocumentService {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Generates next sequential document number (e.g. BD-QT-2026-0001)
   */
  async generateDocumentNumber(profileKey: 'bd' | 'international', docType: string): Promise<string> {
    const prefix = profileKey === 'bd' ? 'BD' : 'INT';
    const typeAbbrMap: Record<string, string> = {
      proposal: 'PROP',
      quotation: 'QT',
      nda: 'NDA',
      agreement: 'AGR',
    };
    const abbr = typeAbbrMap[docType] || 'DOC';
    const year = new Date().getFullYear();

    // Query highest document number matching pattern
    const pattern = `${prefix}-${abbr}-${year}-%`;
    const { data } = await this.supabase
      .from('doc_documents')
      .select('document_number')
      .like('document_number', pattern)
      .order('document_number', { ascending: false })
      .limit(1);

    let nextSeq = 1;
    if (data && data.length > 0) {
      const parts = data[0].document_number.split('-');
      const lastSeq = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    const seqPadded = nextSeq.toString().padStart(4, '0');
    return `${prefix}-${abbr}-${year}-${seqPadded}`;
  }

  /**
   * Records an audit or client view event into doc_events
   */
  async recordEvent(params: {
    documentId: string;
    versionId?: string;
    accessLinkId?: string;
    eventType: string;
    actorType: 'staff' | 'client' | 'system';
    actorReference?: string;
    clientIp?: string;
    userAgent?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      await this.supabase.from('doc_events').insert({
        document_id: params.documentId,
        document_version_id: params.versionId || null,
        access_link_id: params.accessLinkId || null,
        event_type: params.eventType,
        actor_type: params.actorType,
        actor_reference: params.actorReference || null,
        ip_hash: params.clientIp ? hashClientIp(params.clientIp) : null,
        user_agent_category: params.userAgent || null,
        metadata_json: params.metadata || {},
      });
    } catch (err) {
      console.error('Failed to log document event:', err);
    }
  }

  /**
   * Publishes a draft document:
   * 1. Freezes current content & data into an immutable doc_versions row
   * 2. Calculates cryptographic SHA-256 document hash
   * 3. Generates high-entropy bearer token and saves its SHA-256 hash in doc_access_links
   * 4. Updates document status to 'published'
   * 5. Returns the single-use unhashed raw token for sharing
   */
  async publishDocument(params: {
    documentId: string;
    expiresInDays: number;
    otpPolicy: OtpPolicy;
    allowedActions: ClientAction[];
    userId?: string;
  }): Promise<{ rawToken: string; publicUrl: string; versionNumber: number }> {
    // 1. Fetch document, client, profile, line items, milestones
    const { data: doc, error: docError } = await this.supabase
      .from('doc_documents')
      .select('*, client:doc_clients(*), profile:doc_business_profiles(*)')
      .eq('id', params.documentId)
      .single();

    if (docError || !doc) {
      throw new Error(`Document not found: ${docError?.message}`);
    }

    const { data: lineItems } = await this.supabase
      .from('doc_line_items')
      .select('*')
      .eq('document_id', params.documentId)
      .order('sort_order', { ascending: true });

    const { data: milestones } = await this.supabase
      .from('doc_payment_milestones')
      .select('*')
      .eq('document_id', params.documentId)
      .order('sort_order', { ascending: true });

    // 2. Fetch authoritative live entity & banking details from Billing Hub for historical snapshot
    let liveEntitySnapshot: Record<string, unknown> = doc.profile || {};
    try {
      const entitiesRes = await fetchBillingHubEntities();
      if (entitiesRes.success && entitiesRes.data) {
        const isBd = doc.currency_code === 'BDT';
        const targetEntityCode = isBd ? 'CLTD' : 'CLLC';
        const matched = entitiesRes.data.find(e => e.entity_code === targetEntityCode);
        if (matched) {
          liveEntitySnapshot = {
            id: matched.id,
            entity_code: matched.entity_code,
            legal_name: matched.legal_name,
            legal_entity_name: matched.legal_name,
            display_name: isBd ? 'Creatiancy Bangladesh' : 'Creatiancy International',
            currency_code: matched.default_currency,
            registered_address: matched.registered_address,
            registration_number: matched.registration_number,
            tax_id: matched.tax_id,
            email: matched.email,
            phone: matched.phone,
            website: matched.website,
            payment_instructions: matched.payment_instructions,
            bkash_merchant: matched.bkash_merchant,
            nagad_merchant: matched.nagad_merchant,
            corporate_tax_rate: matched.corporate_tax_rate,
            default_vat_rate: matched.default_vat_rate,
            bank_accounts: matched.bank_accounts || []
          };
        }
      }
    } catch (entityErr) {
      console.warn('[DocumentService] Failed to fetch live Billing Hub entity for version snapshot, using doc.profile fallback:', entityErr);
    }

    // 3. Compute pricing snapshot if quotation/proposal
    const pricingCalculation = calculateDocumentPricing(doc.currency_code, lineItems || []);

    // 3. Determine next version number
    const { data: versions } = await this.supabase
      .from('doc_versions')
      .select('version_number')
      .eq('document_id', params.documentId)
      .order('version_number', { ascending: false })
      .limit(1);

    const nextVersionNumber = versions && versions.length > 0 ? versions[0].version_number + 1 : 1;

    // 4. Assemble content document
    const contentSections = doc.content_json?.sections || [];
    const contentPayload: DocumentContent = {
      schemaVersion: 1,
      documentType: doc.document_type,
      locale: 'en',
      title: doc.title,
      projectName: doc.project_name,
      sections: contentSections,
      lineItems: pricingCalculation.lineItems,
      milestones: milestones || [],
      pricingTotals: {
        subtotal: pricingCalculation.subtotal,
        discountTotal: pricingCalculation.discountTotal,
        taxTotal: pricingCalculation.taxTotal,
        grandTotal: pricingCalculation.grandTotal,
        currency: doc.currency_code,
      },
    };

    const docHash = computeDocumentContentHash({
      documentNumber: doc.document_number,
      version: nextVersionNumber,
      content: contentPayload,
      client: doc.client,
      profile: liveEntitySnapshot,
    });

    // 5. Insert immutable version
    const { data: newVersion, error: versionErr } = await this.supabase
      .from('doc_versions')
      .insert({
        document_id: doc.id,
        version_number: nextVersionNumber,
        content_json: contentPayload,
        client_snapshot_json: doc.client || {},
        business_profile_snapshot_json: liveEntitySnapshot,
        pricing_snapshot_json: pricingCalculation as unknown as Record<string, unknown>,
        actions_snapshot_json: params.allowedActions,
        letterhead_snapshot_json: {},
        document_hash: docHash,
        created_by: params.userId || null,
      })
      .select()
      .single();

    if (versionErr || !newVersion) {
      throw new Error(`Failed to freeze version: ${versionErr?.message}`);
    }

    // 6. Generate high-entropy bearer token and store hash
    const rawToken = generateSecureBearerToken();
    const tokenHash = hashBearerToken(rawToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + params.expiresInDays);

    const { data: accessLink, error: linkErr } = await this.supabase
      .from('doc_access_links')
      .insert({
        document_id: doc.id,
        token_hash: tokenHash,
        expires_at: expiresAt.toISOString(),
        otp_policy: params.otpPolicy,
        allowed_actions_json: params.allowedActions,
        created_by: params.userId || null,
      })
      .select()
      .single();

    if (linkErr || !accessLink) {
      throw new Error(`Failed to create access link: ${linkErr?.message}`);
    }

    // 7. Update document status and pointers
    await this.supabase
      .from('doc_documents')
      .update({
        status: 'published' as DocumentStatus,
        current_version_id: newVersion.id,
        active_access_id: accessLink.id,
        published_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', doc.id);

    // 8. Record publishing audit event
    await this.recordEvent({
      documentId: doc.id,
      versionId: newVersion.id,
      accessLinkId: accessLink.id,
      eventType: 'document_published',
      actorType: 'staff',
      actorReference: params.userId,
      metadata: { version: nextVersionNumber, docNumber: doc.document_number },
    });

    return {
      rawToken,
      publicUrl: `/p/${rawToken}`,
      versionNumber: nextVersionNumber,
    };
  }

  /**
   * Resolves a public bearer token to a client-safe document view model.
   * Strips all internal database IDs, internal notes, and hashes.
   */
  async resolvePublicDocument(rawToken: string, clientIp?: string, userAgent?: string) {
    const tokenHash = hashBearerToken(rawToken);

    // 1. Fetch access link
    const { data: link, error: linkErr } = await this.supabase
      .from('doc_access_links')
      .select('*, document:doc_documents(*)')
      .eq('token_hash', tokenHash)
      .single();

    if (linkErr || !link || !link.document) {
      return { error: 'INVALID_DOCUMENT_LINK', message: 'This document link is invalid.' };
    }

    // Check revocation
    if (link.revoked_at) {
      return { error: 'DOCUMENT_LINK_REVOKED', message: 'This document link has been revoked.' };
    }

    // Check expiry
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return { error: 'DOCUMENT_LINK_EXPIRED', message: 'This document link has expired.' };
    }

    const doc = link.document as DocumentRecord;

    // 2. Fetch current frozen version
    const { data: version, error: versionErr } = await this.supabase
      .from('doc_versions')
      .select('*')
      .eq('id', doc.current_version_id)
      .single();

    if (versionErr || !version) {
      return { error: 'DOCUMENT_UNAVAILABLE', message: 'Document version is currently unavailable.' };
    }

    // 3. Record public view event
    await this.recordEvent({
      documentId: doc.id,
      versionId: version.id,
      accessLinkId: link.id,
      eventType: 'public_link_opened',
      actorType: 'client',
      clientIp,
      userAgent,
      metadata: { documentNumber: doc.document_number, version: version.version_number },
    });

    // 4. Return strictly safe view model (Zero internal IDs/hashes)
    return {
      document: {
        number: doc.document_number,
        type: doc.document_type,
        title: doc.title,
        projectName: doc.project_name,
        currency: doc.currency_code,
        status: doc.status,
        publishedAt: version.published_at,
        expiresAt: link.expires_at,
      },
      client: {
        companyName: (version.client_snapshot_json as Record<string, unknown>)?.company_name,
        contactName: (version.client_snapshot_json as Record<string, unknown>)?.contact_name,
        email: (version.client_snapshot_json as Record<string, unknown>)?.email,
      },
      businessProfile: {
        legalEntityName: (version.business_profile_snapshot_json as Record<string, unknown>)?.legal_entity_name || (version.business_profile_snapshot_json as Record<string, unknown>)?.legal_name,
        displayName: (version.business_profile_snapshot_json as Record<string, unknown>)?.display_name,
        currencyCode: (version.business_profile_snapshot_json as Record<string, unknown>)?.currency_code,
        address: (version.business_profile_snapshot_json as Record<string, unknown>)?.registered_address || (version.business_profile_snapshot_json as Record<string, unknown>)?.address_json,
        contact: {
          email: (version.business_profile_snapshot_json as Record<string, unknown>)?.email,
          phone: (version.business_profile_snapshot_json as Record<string, unknown>)?.phone,
          website: (version.business_profile_snapshot_json as Record<string, unknown>)?.website,
        },
        paymentInstructions: (version.business_profile_snapshot_json as Record<string, unknown>)?.payment_instructions,
        bankAccounts: (version.business_profile_snapshot_json as Record<string, unknown>)?.bank_accounts,
        bkashMerchant: (version.business_profile_snapshot_json as Record<string, unknown>)?.bkash_merchant,
        nagadMerchant: (version.business_profile_snapshot_json as Record<string, unknown>)?.nagad_merchant,
      },
      content: version.content_json,
      allowedActions: link.allowed_actions_json,
      versionNumber: version.version_number,
      versionId: version.id, // opaque UUID reference needed for signing exact version
    };
  }
}

