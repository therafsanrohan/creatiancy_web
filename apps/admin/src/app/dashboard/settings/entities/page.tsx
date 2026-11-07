import Link from 'next/link'
import { fetchBillingHubEntities } from '@/services/billing-hub-client'
import { 
  Building2, 
  Landmark, 
  FileText, 
  CreditCard, 
  ShieldCheck, 
  Smartphone, 
  ExternalLink,
  AlertTriangle
} from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function BusinessEntitiesSettingsPage() {
  let entities: any[] = []
  let errorMsg: string | null = null

  try {
    const res = await fetchBillingHubEntities()
    entities = res.data || []
  } catch (err: any) {
    errorMsg = err.message || 'Unable to connect to Billing Hub. Ensure service is reachable.'
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Creatiancy Authoritative Settings
            </span>
            <span className="text-xs text-gray-300">&bull;</span>
            <span className="text-[11px] text-gray-400 font-mono">Source: Billing Hub API</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-[#9B1C22]" />
            Business Entities &amp; Banking Directory
          </h1>
          <p className="text-sm text-gray-500 mt-1 max-w-2xl">
            Live legal profiles, bank routing information, and invoice payment instructions retrieved directly from Creatiancy Billing Hub.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/documents/new"
            className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
          >
            Create Document
          </Link>
          <a
            href="http://localhost:3002/billing/settings/entities"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            Manage in Billing Hub
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Error Notice if any */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-800">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold mb-0.5">Billing Hub Connection Notice</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Entities Grid */}
      <div className="grid grid-cols-1 gap-8">
        {entities.map((entity: any) => {
          const isBd = entity.entity_code === 'CLTD' || entity.default_currency === 'BDT'
          const bankAccounts = entity.bank_accounts || []

          return (
            <div
              key={entity.id}
              className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-6"
            >
              {/* Entity Title Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-base ${
                      isBd ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {entity.entity_code}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-[#1E1E1E]">{entity.legal_name}</h2>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        {entity.default_currency}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 font-mono mt-0.5">
                      Reg: {entity.registration_number || 'N/A'} • Tax/BIN: {entity.tax_id || 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Issuing Entity
                  </span>
                </div>
              </div>

              {/* 3 Structured Specification Sections */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* SECTION A: LEGAL REGISTRATION DETAILS */}
                <div className="bg-[#FBFDF9] p-5 rounded-xl border border-gray-200/80 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-700">
                    <Building2 className="w-4 h-4 text-[#9B1C22]" />
                    <span>A. Legal Registration</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-gray-400 text-[11px] block">Corporate Entity Name</span>
                      <span className="font-semibold text-gray-900">{entity.legal_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-[11px] block">Registered Office</span>
                      <span className="text-gray-700 leading-relaxed block">
                        {entity.registered_address || 'Not specified'}
                        {entity.postal_code ? `, ${entity.postal_code}` : ''}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-200">
                      <div>
                        <span className="text-gray-400 text-[11px] block">Registration No</span>
                        <span className="font-mono text-gray-800 font-medium">
                          {entity.registration_number || '-'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-[11px] block">TIN / BIN / Tax ID</span>
                        <span className="font-mono text-gray-800 font-medium">{entity.tax_id || '-'}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-200">
                      <div>
                        <span className="text-gray-400 text-[11px] block">Standard VAT Rate</span>
                        <span className="font-semibold text-gray-900">{entity.default_vat_rate || 0}%</span>
                      </div>
                      <div>
                        <span className="text-gray-400 text-[11px] block">Corporate Tax Rate</span>
                        <span className="font-semibold text-gray-900">{entity.corporate_tax_rate || 0}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION B: DEFAULT BANK ACCOUNT & ROUTING DETAILS */}
                <div className="bg-[#FBFDF9] p-5 rounded-xl border border-gray-200/80 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-700">
                    <Landmark className="w-4 h-4 text-[#9B1C22]" />
                    <span>B. Bank Routing Coordinates</span>
                  </div>
                  {bankAccounts.length === 0 ? (
                    <div className="p-4 rounded-lg bg-gray-100 text-center text-xs text-gray-500">
                      No corporate bank account attached to this entity in Billing Hub.
                    </div>
                  ) : (
                    bankAccounts.map((bank: any) => (
                      <div key={bank.id || bank.account_number} className="space-y-2 text-xs">
                        <div>
                          <span className="text-gray-400 text-[11px] block">Bank Name</span>
                          <span className="font-bold text-gray-900">{bank.bank_name}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 text-[11px] block">Account Holder</span>
                          <span className="font-semibold text-gray-800">{bank.account_holder}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 text-[11px] block">Account Number</span>
                          <span className="font-mono font-bold text-[#9B1C22] text-sm tracking-wide">
                            {bank.account_number}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-200">
                          <div>
                            <span className="text-gray-400 text-[11px] block">Branch Name</span>
                            <span className="text-gray-700">{bank.branch || 'Principal'}</span>
                          </div>
                          <div>
                            <span className="text-gray-400 text-[11px] block">Routing Number</span>
                            <span className="font-mono text-gray-800">{bank.routing_number || '-'}</span>
                          </div>
                        </div>
                        {bank.swift_bic && (
                          <div className="pt-1 border-t border-gray-200">
                            <span className="text-gray-400 text-[11px] block">SWIFT / BIC Code</span>
                            <span className="font-mono font-bold text-blue-700">{bank.swift_bic}</span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* SECTION C: DEFAULT PAYMENT INSTRUCTIONS */}
                <div className="bg-[#FBFDF9] p-5 rounded-xl border border-gray-200/80 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-700">
                    <FileText className="w-4 h-4 text-[#9B1C22]" />
                    <span>C. Invoice Payment Instructions</span>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="text-gray-400 text-[11px] block mb-1">
                        Rendered on Invoices &amp; Quotations
                      </span>
                      <div className="p-3 bg-white rounded-lg border border-gray-200 text-gray-800 font-mono text-[11px] whitespace-pre-wrap leading-relaxed">
                        {entity.payment_instructions || 'Please remit settlement to the corporate bank details listed on this invoice.'}
                      </div>
                    </div>

                    {(entity.bkash_merchant || entity.nagad_merchant) && (
                      <div className="pt-2 border-t border-gray-200 space-y-1.5">
                        <span className="text-gray-400 text-[11px] block font-semibold">
                          Mobile Financial Services (MFS)
                        </span>
                        {entity.bkash_merchant && (
                          <div className="flex items-center justify-between p-2 rounded bg-white border border-gray-200">
                            <span className="text-[11px] font-semibold text-pink-600">bKash Merchant</span>
                            <span className="font-mono font-bold text-gray-900">{entity.bkash_merchant}</span>
                          </div>
                        )}
                        {entity.nagad_merchant && (
                          <div className="flex items-center justify-between p-2 rounded bg-white border border-gray-200">
                            <span className="text-[11px] font-semibold text-orange-600">Nagad Merchant</span>
                            <span className="font-mono font-bold text-gray-900">{entity.nagad_merchant}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
