import { createClient } from '@/utils/supabase/server'
import DocumentBuilder from '@/components/DocumentBuilder'
import { fetchBillingHubEntities } from '@/services/billing-hub-client'

export default async function NewDocumentPage() {
  const supabase = await createClient()

  // 1. Fetch authoritative entities from Billing Hub
  const entitiesResponse = await fetchBillingHubEntities()
  const billingHubEntities = entitiesResponse.data || []

  // Fallback to local doc_business_profiles if needed
  const { data: businessProfiles } = await supabase
    .from('doc_business_profiles')
    .select('id, profile_key, legal_entity_name, display_name, currency_code')
    .eq('is_active', true)

  // 2. Fetch existing clients for quick picker
  const { data: existingClients } = await supabase
    .from('doc_clients')
    .select('id, company_name, contact_name, email')
    .order('company_name', { ascending: true })

  // 3. Fetch active service catalog items
  const { data: serviceCatalog } = await supabase
    .from('doc_service_catalog')
    .select('id, service_code, name, description, unit, default_bdt_rate, default_usd_rate')
    .eq('is_active', true)
    .order('name', { ascending: true })

  return (
    <div className="py-2">
      <DocumentBuilder
        businessProfiles={businessProfiles || []}
        billingHubEntities={billingHubEntities}
        existingClients={existingClients || []}
        serviceCatalog={serviceCatalog || []}
      />
    </div>
  )
}

