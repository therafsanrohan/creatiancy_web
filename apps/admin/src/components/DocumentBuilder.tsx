'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Building2, Globe, FileText, ArrowLeft, ArrowRight, Check, Plus,
  Trash2, DollarSign, Calendar, Eye, AlertCircle, RefreshCw, Printer, Shield, ChevronDown
} from 'lucide-react'
import { calculateDocumentPricing, formatMoney } from '@/services/pricing'
import { DOCUMENT_TEMPLATES } from '@/services/templates'
import { DocumentType, CurrencyCode, DocumentLineItem, DocumentPaymentMilestone, DocumentSection } from '@/types/docs'
import { BillingHubEntity } from '@/services/billing-hub-client'

interface DocumentBuilderProps {
  businessProfiles: Array<{
    id: string
    profile_key: string
    legal_entity_name: string
    display_name: string
    currency_code: string
  }>
  billingHubEntities?: BillingHubEntity[]
  existingClients: Array<{
    id: string
    company_name: string
    contact_name: string
    email: string
  }>
  serviceCatalog: Array<{
    id: string
    service_code: string
    name: string
    description: string
    unit: string
    default_bdt_rate: number
    default_usd_rate: number
  }>
  initialDocument?: any
}

export default function DocumentBuilder({
  businessProfiles,
  billingHubEntities = [],
  existingClients,
  serviceCatalog,
  initialDocument,
}: DocumentBuilderProps) {
  const router = useRouter()
  const [step, setStep] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showLivePreview, setShowLivePreview] = useState<boolean>(false)

  // Step 1: Profile & Type
  const [selectedProfileKey, setSelectedProfileKey] = useState<'bd' | 'international'>(
    initialDocument?.business_profile_key || 'bd'
  )
  const [selectedDocType, setSelectedDocType] = useState<DocumentType>(
    initialDocument?.document_type || 'quotation'
  )

  // Step 2: Client & Engagement
  const [clientMode, setClientMode] = useState<'existing' | 'new'>('new')
  const [selectedClientId, setSelectedClientId] = useState<string>(
    initialDocument?.client_id || ''
  )
  const [newClientName, setNewClientName] = useState<string>(
    initialDocument?.client?.company_name || ''
  )
  const [newContactPerson, setNewContactPerson] = useState<string>(
    initialDocument?.client?.contact_name || ''
  )
  const [newClientEmail, setNewClientEmail] = useState<string>(
    initialDocument?.client?.email || ''
  )
  const [newClientCountry, setNewClientCountry] = useState<string>('Bangladesh')

  const [projectName, setProjectName] = useState<string>(
    initialDocument?.project_name || 'Design System & Digital Engineering'
  )
  const [documentTitle, setDocumentTitle] = useState<string>(
    initialDocument?.title || 'Brand Experience & Web Engineering Proposal'
  )

  // Step 3: Sections & Content
  const [sections, setSections] = useState<DocumentSection[]>(() => {
    if (initialDocument?.content_json?.sections) {
      return initialDocument.content_json.sections
    }
    return DOCUMENT_TEMPLATES[selectedDocType]?.defaultSections || []
  })

  // Step 4: Line Items & Commercials
  const [lineItems, setLineItems] = useState<DocumentLineItem[]>(() => {
    if (initialDocument?.content_json?.lineItems) {
      return initialDocument.content_json.lineItems
    }
    return [
      {
        id: '1',
        description: 'Brand Architecture & Design System - Comprehensive component library and art direction',
        unit: 'Milestone',
        quantity: 1,
        unit_price: selectedProfileKey === 'bd' ? 150000 : 2500,
        line_subtotal: selectedProfileKey === 'bd' ? 150000 : 2500,
        sort_order: 1,
      },
      {
        id: '2',
        description: 'Production Web Engineering - Next.js 15, headless CMS integration, CWV optimization',
        unit: 'Milestone',
        quantity: 1,
        unit_price: selectedProfileKey === 'bd' ? 220000 : 3500,
        line_subtotal: selectedProfileKey === 'bd' ? 220000 : 3500,
        sort_order: 2,
      },
    ]
  })

  // Discount & Taxes
  const [discountType, setDiscountType] = useState<'none' | 'fixed' | 'percentage'>('none')
  const [discountValue, setDiscountValue] = useState<number>(0)
  const [vatPercentage, setVatPercentage] = useState<number>(selectedProfileKey === 'bd' ? 5 : 0)
  const [vatType, setVatType] = useState<'exclusive' | 'inclusive'>('exclusive')

  // Payment Milestones
  const [milestones, setMilestones] = useState<DocumentPaymentMilestone[]>(() => {
    if (initialDocument?.content_json?.milestones) {
      return initialDocument.content_json.milestones
    }
    return [
      {
        id: 'm1',
        title: 'Advance Mobilization Deposit',
        percentage: 50,
        amount: 0,
        due_condition: 'Upon signing of this document and engagement kickoff',
        sort_order: 1,
      },
      {
        id: 'm2',
        title: 'Final Production Handover',
        percentage: 50,
        amount: 0,
        due_condition: 'Upon deployment to live server and milestone acceptance',
        sort_order: 2,
      },
    ]
  })

  // Terms & Conditions
  const [terms, setTerms] = useState<string[]>(() => {
    if (initialDocument?.content_json?.terms) {
      return initialDocument.content_json.terms
    }
    return DOCUMENT_TEMPLATES[selectedDocType]?.defaultTerms || []
  })

  // Currency
  const currentCurrency: CurrencyCode = selectedProfileKey === 'bd' ? 'BDT' : 'USD'

  // Pricing calculations
  const pricing = calculateDocumentPricing(
    currentCurrency,
    lineItems,
    discountType,
    discountValue,
    vatPercentage,
    vatType === 'inclusive'
  )

  // Update milestones when total changes
  const computedMilestones = milestones.map((m) => {
    const pct = m.percentage || 0
    const amt = Math.round((pricing.grandTotal * pct) / 100)
    return { ...m, amount: amt }
  })

  // Resolved entity & client labels
  const resolvedProfile = billingHubEntities.find(
    (e) => (selectedProfileKey === 'bd' ? e.legal_name.includes('Limited') : e.legal_name.includes('LLC'))
  ) || {
    legal_name: selectedProfileKey === 'bd' ? 'Creatiancy Limited' : 'Creatiancy LLC',
    default_currency: currentCurrency,
    registration_number: selectedProfileKey === 'bd' ? 'C-198421/2024' : 'DE-7492014',
    registered_address: selectedProfileKey === 'bd' ? 'Banani, Dhaka-1213, Bangladesh' : 'Wilmington, Delaware, USA',
  }

  const resolvedClientName = clientMode === 'existing'
    ? existingClients.find((c) => c.id === selectedClientId)?.company_name || 'Client Representative'
    : newClientName || 'Prospective Client'

  // Section Management
  const handleAddSection = () => {
    const newSec: DocumentSection = {
      id: `sec_${Date.now()}`,
      type: 'rich_text',
      title: 'New Section Header',
      content: 'Provide detailed project specifications, terms, or strategic context here.',
      order: sections.length + 1,
    }
    setSections([...sections, newSec])
  }

  const handleUpdateSection = (id: string, updates: Partial<DocumentSection>) => {
    setSections(sections.map((s) => (s.id === id ? { ...s, ...updates } : s)))
  }

  const handleRemoveSection = (id: string) => {
    setSections(sections.filter((s) => s.id !== id))
  }

  // Line Item Management
  const handleAddLineItem = () => {
    const newItem: DocumentLineItem = {
      id: `item_${Date.now()}`,
      description: 'Scope definition and deliverable details',
      unit: 'Milestone',
      quantity: 1,
      unit_price: selectedProfileKey === 'bd' ? 50000 : 1000,
      line_subtotal: selectedProfileKey === 'bd' ? 50000 : 1000,
      sort_order: lineItems.length + 1,
    }
    setLineItems([...lineItems, newItem])
  }

  const handleUpdateLineItem = (id: string, updates: Partial<DocumentLineItem>) => {
    setLineItems(lineItems.map((item) => {
      if (item.id === id) {
        const updated = { ...item, ...updates }
        updated.line_subtotal = (updated.quantity || 1) * (updated.unit_price || 0)
        return updated
      }
      return item
    }))
  }

  const handleRemoveLineItem = (id: string) => {
    setLineItems(lineItems.filter((item) => item.id !== id))
  }

  // Save Document
  const handleSaveDraft = async () => {
    setLoading(true)
    setErrorMessage(null)

    try {
      const selectedProfile = businessProfiles.find(
        (p) => p.profile_key === selectedProfileKey || p.currency_code === currentCurrency
      ) || businessProfiles[0]

      const payload = {
        title: documentTitle,
        project_name: projectName,
        document_type: selectedDocType,
        business_profile_key: selectedProfileKey,
        business_profile_id: selectedProfile?.id,
        currency_code: currentCurrency,
        client_id: clientMode === 'existing' ? (selectedClientId || undefined) : undefined,
        is_new_client: clientMode === 'new',
        new_client: clientMode === 'new' ? {
          company_name: newClientName || 'Client Partner',
          contact_name: newContactPerson || 'Point of Contact',
          email: newClientEmail || 'contact@client.com',
        } : undefined,
        sections: sections,
        line_items: lineItems.map((item) => ({
          service_id: (item as any).service_id || null,
          description: item.description,
          unit: item.unit || 'Milestone',
          quantity: item.quantity || 1,
          unit_price: item.unit_price || 0,
          discount_type: discountType !== 'none' ? discountType : null,
          discount_value: discountValue || 0,
          tax_rate: vatPercentage || 0,
        })),
        payment_milestones: computedMilestones.map((m) => ({
          label: (m as any).label || (m as any).title || 'Milestone',
          percentage: m.percentage || null,
          amount: m.amount || 0,
          due_condition: m.due_condition || 'Upon completion',
        })),
        notes: '',
        terms: terms,
      }

      const isEdit = Boolean(initialDocument?.id)
      const targetUrl = isEdit ? `/api/admin/documents/${initialDocument.id}` : '/api/admin/documents'
      const method = isEdit ? 'PATCH' : 'POST'

      const res = await fetch(targetUrl, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const contentType = res.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) {
        throw new Error(`Server returned unexpected response (status ${res.status}). Please check network or session.`)
      }

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error?.message || data.error || 'Failed to save document draft.')
      }

      const docId = data.document?.id || data.id || initialDocument?.id
      if (docId) {
        router.push(`/dashboard/documents/${docId}`)
      } else {
        router.push('/dashboard/documents')
      }
      router.refresh()
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Wizard Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/dashboard/documents"
              className="text-gray-500 hover:text-gray-800 text-xs font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Documents
            </Link>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            {initialDocument ? `Edit ${initialDocument.document_number}` : 'Document Creation Wizard'}
          </h2>
          <p className="text-xs text-gray-500">
            Create, configure and issue commercial documents with authoritative Billing Hub pricing rules.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLivePreview(!showLivePreview)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors ${showLivePreview ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
              }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showLivePreview ? 'Hide Preview' : 'Live Preview'}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={loading}
            className="px-4 py-1.5 bg-[#9B1C22] hover:bg-[#82151B] disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            {loading ? 'Saving...' : 'Save Draft'}
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Grid: Form on Left, Optional Live Preview on Right */}
      <div className={`grid grid-cols-1 ${showLivePreview ? 'lg:grid-cols-12' : ''} gap-6`}>
        {/* Editor Form Column */}
        <div className={`${showLivePreview ? 'lg:col-span-6' : 'max-w-4xl mx-auto w-full'} space-y-6`}>
          {/* Step Navigation Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-gray-100 rounded-xl text-xs font-semibold text-center">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`py-2 rounded-lg transition-colors ${step === 1 ? 'bg-white text-[#9B1C22] shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              1. Type & Entity
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className={`py-2 rounded-lg transition-colors ${step === 2 ? 'bg-white text-[#9B1C22] shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              2. Client Info
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className={`py-2 rounded-lg transition-colors ${step === 3 ? 'bg-white text-[#9B1C22] shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              3. Scope & Clauses
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className={`py-2 rounded-lg transition-colors ${step === 4 ? 'bg-white text-[#9B1C22] shadow-xs' : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              4. Commercials
            </button>
          </div>

          {/* STEP 1: DOCUMENT TYPE & ISSUING ENTITY */}
          {step === 1 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
              <div>
                <h3 className="font-bold text-gray-900 text-sm sm:text-base">Document Classification</h3>
                <p className="text-xs text-gray-500 mt-0.5">Select the category of commercial document to draft.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { type: 'quotation', label: 'Quotation', desc: 'Detailed pricing, line items, VAT, and milestone schedule.' },
                  { type: 'proposal', label: 'Proposal', desc: 'Strategy, creative scope, deliverables, timeline & investment.' },
                  { type: 'nda', label: 'Mutual NDA', desc: 'Confidentiality protection and proprietary covenant.' },
                  { type: 'agreement', label: 'Service Agreement', desc: 'Master services contract, IP rights, warranties & liability.' },
                ].map((doc) => (
                  <button
                    key={doc.type}
                    type="button"
                    onClick={() => {
                      setSelectedDocType(doc.type as DocumentType)
                      setSections(DOCUMENT_TEMPLATES[doc.type as DocumentType]?.defaultSections || [])
                      setTerms(DOCUMENT_TEMPLATES[doc.type as DocumentType]?.defaultTerms || [])
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all ${selectedDocType === doc.type
                        ? 'border-[#9B1C22] bg-red-50/50 shadow-xs ring-1 ring-[#9B1C22]/20'
                        : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <div className="font-bold text-xs sm:text-sm text-gray-900">{doc.label}</div>
                    <div className="text-[11px] text-gray-500 mt-1 leading-relaxed">{doc.desc}</div>
                  </button>
                ))}
              </div>

              {/* Issuing Entity Selection */}
              <div className="pt-4 border-t border-gray-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-gray-900 text-xs sm:text-sm">Issuing Legal Entity</h4>
                    <p className="text-[11px] text-gray-500">Authoritative legal and currency configuration from Billing Hub.</p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#9B1C22] bg-red-50 px-2 py-0.5 rounded-full">
                    Billing Hub Sync
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProfileKey('bd')
                      setVatPercentage(5)
                    }}
                    className={`p-4 rounded-xl border text-left transition-all ${selectedProfileKey === 'bd'
                        ? 'border-[#9B1C22] bg-red-50/50 shadow-xs ring-1 ring-[#9B1C22]/20'
                        : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs sm:text-sm text-gray-900">Creatiancy Limited</div>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">BDT (৳)</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">Banani, Dhaka-1213, Bangladesh</p>
                    <div className="mt-2 text-[10px] text-gray-400 font-mono">BIN/TIN compliant • 5% standard VAT</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProfileKey('international')
                      setVatPercentage(0)
                    }}
                    className={`p-4 rounded-xl border text-left transition-all ${selectedProfileKey === 'international'
                        ? 'border-[#9B1C22] bg-red-50/50 shadow-xs ring-1 ring-[#9B1C22]/20'
                        : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs sm:text-sm text-gray-900">Creatiancy LLC</div>
                      <span className="text-xs font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">USD ($)</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">Wilmington, Delaware, USA</p>
                    <div className="mt-2 text-[10px] text-gray-400 font-mono">International Retainer • SWIFT routing</div>
                  </button>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 bg-[#9B1C22] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#82151B] transition-colors"
                >
                  Continue to Client Info <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: CLIENT INFORMATION & TITLE */}
          {step === 2 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
              <div>
                <h3 className="font-bold text-gray-900 text-sm sm:text-base">Document & Client Profile</h3>
                <p className="text-xs text-gray-500 mt-0.5">Define engagement details and client representative information.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Document Title</label>
                  <input
                    type="text"
                    value={documentTitle}
                    onChange={(e) => setDocumentTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                    placeholder="e.g. Brand Architecture & Web Development Agreement"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Project Name</label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                    placeholder="e.g. Acme Inc. Web Relaunch & CMS Integration"
                  />
                </div>
              </div>

              {/* Client Selector Mode */}
              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div className="flex items-center gap-4 text-xs font-medium text-gray-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="clientMode"
                      checked={clientMode === 'new'}
                      onChange={() => setClientMode('new')}
                      className="text-[#9B1C22] focus:ring-[#9B1C22]"
                    />
                    <span>New Client Partner</span>
                  </label>
                  {existingClients.length > 0 && (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="clientMode"
                        checked={clientMode === 'existing'}
                        onChange={() => setClientMode('existing')}
                        className="text-[#9B1C22] focus:ring-[#9B1C22]"
                      />
                      <span>Select Existing Client ({existingClients.length})</span>
                    </label>
                  )}
                </div>

                {clientMode === 'new' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Company / Organization</label>
                      <input
                        type="text"
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                        placeholder="e.g. Apex Innovations Ltd."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Person</label>
                      <input
                        type="text"
                        value={newContactPerson}
                        onChange={(e) => setNewContactPerson(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                        placeholder="e.g. John Doe, VP Marketing"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Work Email</label>
                      <input
                        type="email"
                        value={newClientEmail}
                        onChange={(e) => setNewClientEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                        placeholder="e.g. john@acme.com"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Jurisdiction / Country</label>
                      <input
                        type="text"
                        value={newClientCountry}
                        onChange={(e) => setNewClientCountry(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                        placeholder="e.g. Bangladesh / United States"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Existing Client Directory</label>
                    <select
                      value={selectedClientId}
                      onChange={(e) => setSelectedClientId(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                    >
                      <option value="">-- Choose Client --</option>
                      {existingClients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.company_name} ({c.contact_name}) - {c.email}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 bg-[#9B1C22] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#82151B] transition-colors"
                >
                  Continue to Scope & Clauses <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SECTIONS, SCOPE & CLAUSES */}
          {step === 3 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base">Document Content & Clauses</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Customize editorial narrative, deliverables, and terms.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddSection}
                  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Section
                </button>
              </div>

              {/* Sections list */}
              <div className="space-y-4">
                {sections.map((section, idx) => (
                  <div key={section.id} className="p-4 rounded-xl border border-gray-200 bg-[#FBFDF9]/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        Section {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSection(section.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors"
                        title="Remove section"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={section.title}
                        onChange={(e) => handleUpdateSection(section.id, { title: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                        placeholder="Section Title"
                      />
                    </div>

                    <div>
                      <textarea
                        rows={4}
                        value={section.content || ''}
                        onChange={(e) => handleUpdateSection(section.id, { content: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 leading-relaxed focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
                        placeholder="Section content or legal clauses..."
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-4 py-2 bg-[#9B1C22] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#82151B] transition-colors"
                >
                  Continue to Commercials <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: COMMERCIALS, LINE ITEMS & TOTALS */}
          {step === 4 && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base">Itemized Commercials & Rates</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Authoritative calculation engine with currency separation.</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddLineItem}
                  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>

              {/* Line items list */}
              <div className="space-y-3">
                {lineItems.map((item, index) => {
                  const itemId = item.id || `item_${index}`
                  return (
                    <div key={itemId} className="p-3.5 rounded-xl border border-gray-200 bg-[#FBFDF9]/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-gray-400">Item #{index + 1}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItem(itemId)}
                          className="text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete line item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <div className="sm:col-span-6">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => handleUpdateLineItem(itemId, { description: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-900"
                            placeholder="Service scope & description"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            value={item.unit_price}
                            onChange={(e) => handleUpdateLineItem(itemId, { unit_price: parseFloat(e.target.value) || 0 })}
                            className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-900"
                            placeholder={`Rate (${currentCurrency})`}
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <div className="text-right px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-900">
                            {formatMoney(item.unit_price * (item.quantity || 1), currentCurrency)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Tax & Discount Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700">Commercial Discount</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as any)}
                      className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800"
                    >
                      <option value="none">No Discount</option>
                      <option value="fixed">Fixed Amount ({currentCurrency})</option>
                      <option value="percentage">Percentage (%)</option>
                    </select>
                    {discountType !== 'none' && (
                      <input
                        type="number"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                        className="w-24 px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800"
                        placeholder="Value"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-gray-700">VAT / Applicable Taxes</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={vatPercentage}
                      onChange={(e) => setVatPercentage(parseFloat(e.target.value) || 0)}
                      className="w-20 px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800"
                      placeholder="%"
                    />
                    <select
                      value={vatType}
                      onChange={(e) => setVatType(e.target.value as any)}
                      className="px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800"
                    >
                      <option value="exclusive">Exclusive (Add to subtotal)</option>
                      <option value="inclusive">Inclusive (Included in rate)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Calculation Summary Card */}
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-900">{formatMoney(pricing.subtotal, currentCurrency)}</span>
                </div>
                {pricing.discountTotal > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="font-medium">-{formatMoney(pricing.discountTotal, currentCurrency)}</span>
                  </div>
                )}
                {pricing.taxTotal > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>VAT / Tax ({vatPercentage}%)</span>
                    <span className="font-medium text-gray-900">+{formatMoney(pricing.taxTotal, currentCurrency)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-bold text-gray-900">
                  <span>Grand Total</span>
                  <span className="text-[#9B1C22]">{formatMoney(pricing.grandTotal, currentCurrency)}</span>
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={loading}
                  className="px-5 py-2 bg-[#9B1C22] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#82151B] transition-colors shadow-xs"
                >
                  {loading ? 'Saving...' : 'Save Draft & View Details'} <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live A4 Document Preview Column (Toggleable on desktop) */}
        {showLivePreview && (
          <div className="lg:col-span-6 sticky top-20 self-start">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-lg p-6 sm:p-8 space-y-6 text-gray-900 font-sans max-h-[85vh] overflow-y-auto">
              {/* Header Letterhead Simulation */}
              <div className="flex justify-between items-start border-b border-gray-200 pb-4">
                <div>
                  <div className="h-6 flex items-center mb-1">
                    <img
                      src="/creatiancy-logo.svg"
                      alt="Creatiancy"
                      className="h-5 w-auto object-contain"
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 font-medium">
                    {resolvedProfile.legal_name}
                  </p>
                </div>
                <div className="text-right text-[10px] text-gray-500">
                  <span className="font-mono font-bold text-gray-800 uppercase px-2 py-0.5 rounded bg-gray-100">
                    {selectedDocType.toUpperCase()}
                  </span>
                  <p className="mt-1">Currency: {currentCurrency}</p>
                </div>
              </div>

              {/* Client & Document Metadata */}
              <div className="bg-gray-50 p-3 rounded-lg text-[11px] grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[9px] font-bold text-gray-400 uppercase block">Prepared For</span>
                  <span className="font-bold text-gray-800">{resolvedClientName}</span>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-gray-400 uppercase block">Project Engagement</span>
                  <span className="font-bold text-gray-800">{projectName}</span>
                </div>
              </div>

              {/* Title */}
              <div>
                <h3 className="text-base font-bold text-gray-900 tracking-tight">{documentTitle}</h3>
                <div className="w-8 h-0.5 bg-[#9B1C22] mt-1" />
              </div>

              {/* Sections Preview */}
              <div className="space-y-4 text-xs leading-relaxed text-gray-700">
                {sections.map((sec) => (
                  <div key={sec.id} className="space-y-1">
                    <h4 className="font-bold text-[11px] text-gray-900">{sec.title}</h4>
                    <p className="text-[11px] text-gray-600 whitespace-pre-line font-light">{sec.content}</p>
                  </div>
                ))}
              </div>

              {/* Pricing Totals */}
              <div className="border-t border-gray-200 pt-3 flex justify-between items-center text-xs">
                <span className="font-bold text-gray-900">Total Investment:</span>
                <span className="font-bold text-[#9B1C22] text-sm">{formatMoney(pricing.grandTotal, currentCurrency)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
