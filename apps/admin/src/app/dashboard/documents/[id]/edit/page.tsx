import { createClient } from '@/utils/supabase/server'
import { notFound, redirect } from 'next/navigation'
import DocumentBuilder from '@/components/DocumentBuilder'
import { fetchBillingHubEntities } from '@/services/billing-hub-client'

interface EditDocumentPageProps {
  params: Promise<{ id: string }>
}

export default async function EditDocumentPage({ params }: EditDocumentPageProps) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch authoritative entities from Billing Hub
  const entitiesResponse = await fetchBillingHubEntities()
  const billingHubEntities = entitiesResponse.data || []

  // 1. Fetch document
  const { data: doc, error: docErr } = await supabase
    .from('doc_documents')
    .select(`
      *,
      client:doc_clients(*),
      business_profile:doc_business_profiles(*)
    `)
    .eq('id', id)
    .single()

  if (docErr || !doc) {
    notFound()
  }

  // Only drafts can be edited
  if (doc.status !== 'draft') {
    redirect(`/dashboard/documents/${id}`)
  }

  // 2. Fetch line items
  const { data: lineItems } = await supabase
    .from('doc_line_items')
    .select('*')
    .eq('document_id', id)
    .order('sort_order', { ascending: true })

  // 3. Fetch milestones
  const { data: milestones } = await supabase
    .from('doc_payment_milestones')
    .select('*')
    .eq('document_id', id)
    .order('sort_order', { ascending: true })

  // 4. Fetch business profiles
  const { data: businessProfiles } = await supabase
    .from('doc_business_profiles')
    .select('id, profile_key, legal_entity_name, display_name, currency_code')
    .eq('is_active', true)

  // 5. Fetch clients
  const { data: existingClients } = await supabase
    .from('doc_clients')
    .select('id, company_name, contact_name, email')
    .order('company_name', { ascending: true })

  // 6. Fetch service catalog
  const { data: serviceCatalog } = await supabase
    .from('doc_service_catalog')
    .select('id, service_code, name, description, unit, default_bdt_rate, default_usd_rate')
    .eq('is_active', true)
    .order('name', { ascending: true })

  const initialDoc = {
    ...doc,
    business_profile_key: doc.business_profile?.profile_key || (doc.currency_code === 'BDT' ? 'bd' : 'international'),
    sections: doc.content_json?.sections || [],
    line_items: lineItems || [],
    payment_milestones: milestones || [],
  }

  return (
    <div className="py-2">
      <DocumentBuilder
        businessProfiles={businessProfiles || []}
        billingHubEntities={billingHubEntities}
        existingClients={existingClients || []}
        serviceCatalog={serviceCatalog || []}
        initialDocument={initialDoc}
      />
    </div>
  )
}

