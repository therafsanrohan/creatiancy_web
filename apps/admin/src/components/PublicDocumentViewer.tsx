'use client'

import { useState } from 'react'
import {
  Building2, Calendar, Printer, FileText, CheckCircle2,
  ChevronRight, Lock, Eye, AlertCircle, PenTool, Type
} from 'lucide-react'
import { formatMoney } from '@/services/pricing'
import SignatureCanvas from './SignatureCanvas'

interface PublicDocumentViewerProps {
  token: string
  data: {
    document: {
      number: string
      type: string
      title: string
      projectName: string
      currency: 'BDT' | 'USD'
      status: string
      publishedAt: string
      expiresAt?: string
    }
    client: {
      companyName?: string
      contactName?: string
      email?: string
    }
    businessProfile: {
      legalEntityName: string
      displayName: string
      currencyCode: 'BDT' | 'USD'
      address?: any
      contact?: any
    }
    content: {
      title: string
      projectName: string
      sections: Array<{
        id: string
        type: string
        title: string
        content?: string
        items?: any[]
      }>
      lineItems?: Array<{
        description: string
        unit: string
        quantity: number
        unit_price: number
        line_subtotal: number
      }>
      milestones?: Array<{
        label: string
        amount: number
        due_condition: string
      }>
      pricingTotals?: {
        subtotal: number
        discountTotal: number
        taxTotal: number
        grandTotal: number
        currency: 'BDT' | 'USD'
      }
    }
    allowedActions: string[]
    versionNumber: number
    versionId: string
  }
}

export default function PublicDocumentViewer({ token, data }: PublicDocumentViewerProps) {
  const { document: doc, client, businessProfile: profile, content, allowedActions, versionNumber } = data
  const [activeSectionId, setActiveSectionId] = useState<string>('overview')

  // Modals
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false)
  const [isSignModalOpen, setIsSignModalOpen] = useState(false)

  // Revision Form State
  const [revisionMessage, setRevisionMessage] = useState('')
  const [revisionSubmitted, setRevisionSubmitted] = useState(false)
  const [submittingRevision, setSubmittingRevision] = useState(false)

  // Signature Form State
  const [signerName, setSignerName] = useState(client.contactName || '')
  const [signerDesignation, setSignerDesignation] = useState('')
  const [signatureMode, setSignatureMode] = useState<'drawn' | 'typed'>('drawn')
  const [drawnSignatureData, setDrawnSignatureData] = useState<string | null>(null)
  const [typedSignature, setTypedSignature] = useState('')
  const [consentAccepted, setConsentAccepted] = useState(false)
  const [signingSuccess, setSigningSuccess] = useState(false)
  const [submittingSignature, setSubmittingSignature] = useState(false)
  const [signatureError, setSignatureError] = useState<string | null>(null)

  const handlePrint = () => {
    window.print()
  }

  const scrollToSection = (id: string) => {
    setActiveSectionId(id)
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!revisionMessage.trim()) return

    setSubmittingRevision(true)
    try {
      const res = await fetch(`/api/public/documents/${token}/revision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          document_version_id: data.versionId,
          message: revisionMessage,
          client_name: client.contactName,
          client_email: client.email,
        }),
      })

      if (res.ok) {
        setRevisionSubmitted(true)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSubmittingRevision(false)
    }
  }

  const handleSubmitSignature = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signerName || !signerDesignation || !consentAccepted) return

    const signaturePayload = signatureMode === 'drawn' ? drawnSignatureData : typedSignature
    if (!signaturePayload) {
      setSignatureError('Please provide your signature before submitting.')
      return
    }

    setSubmittingSignature(true)
    setSignatureError(null)

    try {
      const idempotencyKey = `sig-${data.versionId}-${Date.now()}`
      const res = await fetch(`/api/public/documents/${token}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          document_version_id: data.versionId,
          signer_name: signerName,
          designation: signerDesignation,
          signer_email: client.email,
          signature_type: signatureMode,
          signature_data_payload: signaturePayload,
          consent_accepted: true,
          idempotency_key: idempotencyKey,
        }),
      })

      const result = await res.json()
      if (!res.ok) {
        throw new Error(result.error?.message || 'Failed to submit signature')
      }

      setSigningSuccess(true)
      setIsSignModalOpen(false)
    } catch (err: any) {
      setSignatureError(err.message || 'Error recording signature')
    } finally {
      setSubmittingSignature(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FBFDF9] text-[#1E1E1E] font-sans selection:bg-[#9B1C22]/10 selection:text-[#9B1C22]">
      {/* Top Client Header (Non-Printable, Sticky) */}
      <header className="no-print sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200/80 ">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-6 flex items-center">
              <img
                src="/creatiancy-logo.svg"
                alt="Creatiancy"
                className="h-5 w-auto object-contain"
              />
            </div>
            <span className="text-gray-300">|</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-600 ">
                {doc.number}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-500">
                v{versionNumber}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-zinc-500" />
              <span className="hidden sm:inline">Print / A4 PDF</span>
            </button>

            {allowedActions.includes('revision') && doc.status !== 'signed' && !signingSuccess && (
              <button
                onClick={() => setIsRevisionModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                Request Revision
              </button>
            )}

            {allowedActions.includes('sign') && doc.status !== 'signed' && !signingSuccess && (
              <button
                onClick={() => setIsSignModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#9B1C22] hover:bg-[#82151B] text-white shadow-sm transition-colors"
              >
                Accept &amp; Sign
              </button>
            )}

            {(doc.status === 'signed' || signingSuccess) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Signed &amp; Approved
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Container with 2-Column Desktop TOC + Continuous Reading Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Success Banner if freshly signed */}
        {signingSuccess && (
          <div className="no-print mb-8 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div>
                <p className="font-semibold">Document Accepted &amp; Digitally Signed</p>
                <p className="text-xs text-emerald-700">
                  Thank you! Your signature has been recorded with immutable audit verification.
                </p>
              </div>
            </div>
            <button
              onClick={handlePrint}
              className="px-3 py-1 bg-emerald-600 text-white rounded text-xs font-medium hover:bg-emerald-700"
            >
              Print Receipt
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Table of Contents Sticky Sidebar (Desktop Only) */}
          <aside className="no-print hidden lg:block lg:col-span-3 sticky top-24 space-y-4">
            <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-sm space-y-3">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Table of Contents
              </h3>
              <nav className="space-y-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => scrollToSection('overview')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${activeSectionId === 'overview'
                      ? 'bg-[#9B1C22]/10 text-[#9B1C22] font-semibold'
                      : 'text-zinc-600 hover:bg-gray-50 '
                    }`}
                >
                  <span>1. Overview &amp; Client</span>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>

                {content.sections?.map((sec, idx) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${activeSectionId === sec.id
                        ? 'bg-[#9B1C22]/10 text-[#9B1C22] font-semibold'
                        : 'text-zinc-600 hover:bg-gray-50 '
                      }`}
                  >
                    <span className="truncate">{idx + 2}. {sec.title}</span>
                    <ChevronRight className="w-3 h-3 opacity-60" />
                  </button>
                ))}

                {content.lineItems && content.lineItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('pricing')}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${activeSectionId === 'pricing'
                        ? 'bg-[#9B1C22]/10 text-[#9B1C22] font-semibold'
                        : 'text-zinc-600 hover:bg-gray-50 '
                      }`}
                  >
                    <span>Commercial Investment</span>
                    <ChevronRight className="w-3 h-3 opacity-60" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => scrollToSection('terms')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors flex items-center justify-between ${activeSectionId === 'terms'
                      ? 'bg-[#9B1C22]/10 text-[#9B1C22] font-semibold'
                      : 'text-zinc-600 hover:bg-gray-50 '
                    }`}
                >
                  <span>Terms &amp; Signatures</span>
                  <ChevronRight className="w-3 h-3 opacity-60" />
                </button>
              </nav>
            </div>

            {/* Entity Snapshot Card */}
            <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-sm text-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                ISSUED BY
              </span>
              <p className="font-bold text-zinc-800 ">{profile.legalEntityName}</p>
              <p className="text-zinc-500 text-[11px] leading-relaxed">
                {profile.currencyCode === 'BDT' ? 'Banani, Dhaka &bull; BDT (৳)' : 'Delaware, USA &bull; USD ($)'}
              </p>
            </div>
          </aside>

          {/* Continuous Document Reading Canvas */}
          <main className="lg:col-span-9 space-y-8">
            <div className="bg-white border border-gray-200/90 rounded-2xl shadow-sm p-6 sm:p-12 md:p-16 space-y-12">

              {/* Header Letterhead Component */}
              <div id="overview" className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-gray-100 pb-8">
                <div>
                  <div className="h-8 flex items-center mb-3">
                    <img
                      src="/creatiancy-logo.svg"
                      alt="Creatiancy"
                      className="h-7 w-auto object-contain"
                    />
                  </div>
                  <div className="text-xs text-zinc-500 space-y-0.5 font-light">
                    <p className="font-semibold text-zinc-800">{profile.legalEntityName}</p>
                    <p>{profile.address?.street || 'House 12, Road 4, Banani'}</p>
                    <p>{profile.address?.city || 'Dhaka'}, {profile.address?.country || 'Bangladesh'}</p>
                    <p>{profile.contact?.email || 'contact@creatiancy.com'}</p>
                  </div>
                </div>

                <div className="text-left sm:text-right space-y-1 text-xs">
                  <div className="inline-block px-3 py-1 rounded bg-zinc-100 font-mono text-xs font-bold text-zinc-800">
                    {doc.number}
                  </div>
                  <p className="text-zinc-400">Version: {versionNumber}</p>
                  <p className="text-zinc-500 font-medium">
                    Issued: {new Date(doc.publishedAt).toLocaleDateString('en-US', { dateStyle: 'long' })}
                  </p>
                  {doc.expiresAt && (
                    <p className="text-zinc-400 text-[11px]">
                      Valid Until: {new Date(doc.expiresAt).toLocaleDateString('en-US', { dateStyle: 'long' })}
                    </p>
                  )}
                </div>
              </div>

              {/* Client & Project Engagement Summary Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-zinc-50/70 p-6 rounded-xl border border-zinc-100 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                    PREPARED FOR
                  </span>
                  <h3 className="font-bold text-sm text-zinc-900">{client.companyName || 'Valued Client'}</h3>
                  <p className="text-zinc-600 font-medium">{client.contactName}</p>
                  <p className="text-zinc-500">{client.email}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                    PROJECT ENGAGEMENT
                  </span>
                  <h3 className="font-bold text-sm text-zinc-900">{doc.projectName}</h3>
                  <p className="text-zinc-600 capitalize">Document Type: {doc.type}</p>
                  <p className="text-zinc-500 font-medium">
                    Currency: {doc.currency} ({doc.currency === 'BDT' ? '৳ BDT' : '$ USD'})
                  </p>
                </div>
              </div>

              {/* Document Title & Accent Bar */}
              <div className="space-y-4">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
                  {doc.title}
                </h1>
                <div className="w-12 h-1 bg-[#9B1C22]" />
              </div>

              {/* Structured Sections */}
              <div className="space-y-10 text-sm leading-relaxed text-zinc-700">
                {content.sections?.map((sec) => (
                  <section key={sec.id} id={sec.id} className="space-y-3 pt-2">
                    <h2 className="text-lg font-bold text-zinc-900 tracking-tight border-b border-gray-100 pb-2">
                      {sec.title}
                    </h2>
                    {sec.content && (
                      <p className="text-zinc-600 font-light whitespace-pre-line leading-relaxed text-sm">
                        {sec.content}
                      </p>
                    )}
                  </section>
                ))}
              </div>

              {/* Responsive Pricing Table (Quotation / Proposal) */}
              {content.lineItems && content.lineItems.length > 0 && (
                <div id="pricing" className="space-y-4 pt-6 border-t border-gray-100">
                  <h2 className="text-lg font-bold text-zinc-900 tracking-tight">
                    Commercial Investment &amp; Deliverables
                  </h2>
                  <div className="overflow-x-auto border border-gray-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-zinc-50 text-zinc-500 border-b border-gray-200 font-medium">
                        <tr>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3 w-16 text-center">Qty</th>
                          <th className="px-4 py-3 w-28 text-right">Unit Rate</th>
                          <th className="px-4 py-3 w-32 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {content.lineItems.map((item, idx) => (
                          <tr key={idx} className="hover:bg-zinc-50/50">
                            <td className="px-4 py-3 text-zinc-900 font-medium">{item.description}</td>
                            <td className="px-4 py-3 text-center text-zinc-500">{item.quantity}</td>
                            <td className="px-4 py-3 text-right text-zinc-500">
                              {formatMoney(item.unit_price, doc.currency)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-zinc-900">
                              {formatMoney(item.line_subtotal, doc.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      {content.pricingTotals && (
                        <tfoot className="bg-zinc-50/70 border-t border-gray-200 font-medium">
                          <tr>
                            <td colSpan={3} className="px-4 py-2.5 text-right text-zinc-500">Subtotal:</td>
                            <td className="px-4 py-2.5 text-right text-zinc-800">
                              {formatMoney(content.pricingTotals.subtotal, doc.currency)}
                            </td>
                          </tr>
                          {content.pricingTotals.discountTotal > 0 && (
                            <tr>
                              <td colSpan={3} className="px-4 py-2 text-right text-rose-600">Discount:</td>
                              <td className="px-4 py-2 text-right text-rose-600">
                                -{formatMoney(content.pricingTotals.discountTotal, doc.currency)}
                              </td>
                            </tr>
                          )}
                          {content.pricingTotals.taxTotal > 0 && (
                            <tr>
                              <td colSpan={3} className="px-4 py-2 text-right text-zinc-500">Taxes &amp; VAT:</td>
                              <td className="px-4 py-2 text-right text-zinc-800">
                                +{formatMoney(content.pricingTotals.taxTotal, doc.currency)}
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td colSpan={3} className="px-4 py-3 text-right font-bold text-sm text-zinc-900">
                              Grand Total:
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-sm text-[#9B1C22]">
                              {formatMoney(content.pricingTotals.grandTotal, doc.currency)}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>
              )}

              {/* Payment Schedule Milestones */}
              {content.milestones && content.milestones.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h2 className="text-lg font-bold text-zinc-900 tracking-tight">
                    Payment Schedule
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {content.milestones.map((m, idx) => (
                      <div key={idx} className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-xs space-y-1">
                        <span className="font-bold text-zinc-900 block">{m.label}</span>
                        <span className="text-[#9B1C22] font-semibold block text-sm">
                          {formatMoney(m.amount, doc.currency)}
                        </span>
                        <span className="text-zinc-500 block text-[11px] font-light">Due condition: {m.due_condition}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bank Routing Details & Payment Instructions (Preserved from Historical Snapshot) */}
              {Boolean((profile as any).paymentInstructions || ((profile as any).bankAccounts && (profile as any).bankAccounts.length > 0)) && (
                <div className="space-y-3 pt-4 border-t border-gray-100 avoid-break">
                  <h3 className="font-bold text-zinc-900 uppercase tracking-wider text-xs">
                    Payment &amp; Bank Settlement Instructions
                  </h3>

                  {(profile as any).paymentInstructions && (
                    <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-200 text-xs font-mono text-zinc-700 leading-relaxed whitespace-pre-line">
                      {(profile as any).paymentInstructions}
                    </div>
                  )}

                  {(profile as any).bankAccounts && (profile as any).bankAccounts.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {(profile as any).bankAccounts.map((b: any) => (
                        <div key={b.id || b.account_number} className="p-3.5 bg-white rounded-lg border border-zinc-200 text-[11px] space-y-1">
                          <span className="font-bold text-zinc-900 block">{b.bank_name} {b.branch ? `(${b.branch})` : ''}</span>
                          <div className="grid grid-cols-2 gap-1 text-zinc-600">
                            <span>A/C: <strong className="text-zinc-900 font-mono">{b.account_number}</strong></span>
                            <span>Holder: <strong className="text-zinc-900">{b.account_holder}</strong></span>
                            {b.routing_number && <span>Routing: <span className="font-mono">{b.routing_number}</span></span>}
                            {b.swift_bic && <span>SWIFT: <span className="font-mono">{b.swift_bic}</span></span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {Boolean((profile as any).bkashMerchant || (profile as any).nagadMerchant) && (
                    <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-zinc-600">
                      {(profile as any).bkashMerchant && (
                        <span>bKash Merchant: <strong className="font-mono text-zinc-900">{(profile as any).bkashMerchant}</strong></span>
                      )}
                      {(profile as any).nagadMerchant && (
                        <span>Nagad Merchant: <strong className="font-mono text-zinc-900">{(profile as any).nagadMerchant}</strong></span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Legal Terms of Engagement */}
              <div id="terms" className="space-y-4 pt-6 border-t border-gray-100 text-xs text-zinc-500 leading-relaxed font-light">
                <h3 className="font-bold text-zinc-800 uppercase tracking-wider text-[11px]">
                  TERMS &amp; GOVERNING CONDITIONS
                </h3>
                <p>
                  1. This document constitutes a formal business instrument issued under the corporate authority of {profile.legalEntityName}.
                </p>
                <p>
                  2. Acceptance authorizes Creatiancy to initiate project schedules in alignment with the specified deliverables.
                </p>
                <p>
                  3. All IP and assets remain the property of Creatiancy until full settlement of scheduled fees.
                </p>
              </div>

              {/* Formal Signature & Authorization Block */}
              <div className="pt-8 border-t border-gray-200 grid grid-cols-2 gap-8 text-xs">
                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">ISSUED BY</span>
                  <p className="font-bold text-zinc-900">{profile.legalEntityName}</p>
                  <div className="h-10 flex items-center">
                    <span className="font-mono text-xs text-[#9B1C22] font-semibold italic">creatiancy authorized</span>
                  </div>
                  <p className="text-zinc-400 text-[11px]">Authorized Signatory</p>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] uppercase font-bold text-zinc-400 block">ACCEPTED &amp; SIGNED BY</span>
                  <p className="font-bold text-zinc-900">{client.companyName || 'Client'}</p>
                  <div className="h-10 flex items-center">
                    {signingSuccess || doc.status === 'signed' ? (
                      <span className="font-mono text-xs text-emerald-600 font-semibold italic">
                        Digitally Signed: {signerName} ({signerDesignation || 'Client Representative'})
                      </span>
                    ) : (
                      <span className="text-zinc-400 italic text-xs">Pending signature</span>
                    )}
                  </div>
                  <p className="text-zinc-400 text-[11px]">Authorized Client Representative</p>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* REVISION REQUEST MODAL */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-gray-100">
            <h3 className="text-lg font-bold text-zinc-900 ">
              Request Document Revision
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Let the Creatiancy team know what adjustments, scope modifications, or timeline changes are needed.
            </p>

            {revisionSubmitted ? (
              <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs space-y-2">
                <p className="font-semibold">Revision request sent successfully.</p>
                <p>Our team will review your feedback and publish an updated version for your approval.</p>
                <button
                  type="button"
                  onClick={() => setIsRevisionModalOpen(false)}
                  className="mt-2 px-3 py-1.5 bg-emerald-700 text-white rounded-lg font-medium"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitRevision} className="space-y-4">
                <textarea
                  rows={4}
                  required
                  value={revisionMessage}
                  onChange={(e) => setRevisionMessage(e.target.value)}
                  placeholder="Detail your requested revisions here..."
                  className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#9B1C22]"
                />

                <div className="flex justify-end gap-2 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setIsRevisionModalOpen(false)}
                    className="px-4 py-2 text-zinc-600 hover:bg-gray-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingRevision}
                    className="px-5 py-2 bg-[#9B1C22] text-white rounded-lg hover:bg-[#82151B]"
                  >
                    {submittingRevision ? 'Sending...' : 'Submit Revision'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ACCEPT & SIGN MODAL */}
      {isSignModalOpen && !signingSuccess && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-xl border border-gray-100">
            <div>
              <h3 className="text-lg font-bold text-zinc-900 ">
                Accept &amp; Digitally Sign Document
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                You are reviewing and approving <span className="font-semibold text-zinc-800">{doc.number}</span> (Version {versionNumber}).
              </p>
            </div>

            {signatureError && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg">
                {signatureError}
              </div>
            )}

            <form onSubmit={handleSubmitSignature} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#9B1C22]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 mb-1">Designation / Role</label>
                  <input
                    type="text"
                    required
                    value={signerDesignation}
                    onChange={(e) => setSignerDesignation(e.target.value)}
                    placeholder="e.g. Managing Director"
                    className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#9B1C22]"
                  />
                </div>
              </div>

              {/* Signature Mode Switcher */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-semibold text-zinc-700">Digital Signature</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSignatureMode('drawn')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 ${signatureMode === 'drawn' ? 'bg-zinc-900 text-white' : 'text-zinc-500'
                        }`}
                    >
                      <PenTool className="w-3 h-3" /> Draw
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatureMode('typed')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 ${signatureMode === 'typed' ? 'bg-zinc-900 text-white' : 'text-zinc-500'
                        }`}
                    >
                      <Type className="w-3 h-3" /> Type
                    </button>
                  </div>
                </div>

                {signatureMode === 'drawn' ? (
                  <SignatureCanvas onSignatureChange={(dataUrl) => setDrawnSignatureData(dataUrl)} />
                ) : (
                  <input
                    type="text"
                    required
                    value={typedSignature}
                    onChange={(e) => setTypedSignature(e.target.value)}
                    placeholder="Type your legal name to sign"
                    className="w-full p-3 font-serif text-lg tracking-wide border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#9B1C22] italic bg-white"
                  />
                )}
              </div>

              <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 space-y-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 rounded text-[#9B1C22] focus:ring-[#9B1C22]"
                  />
                  <span className="text-[11px] text-zinc-600 leading-snug">
                    I confirm that I am an authorized representative of {client.companyName || 'Client'}. I have read and agree to the scope, commercial terms, and conditions outlined in this document.
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 font-semibold">
                <button
                  type="button"
                  onClick={() => setIsSignModalOpen(false)}
                  className="px-4 py-2 text-zinc-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSignature || !consentAccepted}
                  className="px-6 py-2 bg-[#9B1C22] disabled:opacity-50 text-white rounded-lg hover:bg-[#82151B]"
                >
                  {submittingSignature ? 'Recording Signature...' : 'Confirm & Sign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
