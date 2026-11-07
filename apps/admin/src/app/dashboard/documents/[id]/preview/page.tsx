import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import LetterheadPage from '@/components/LetterheadPage'
import PrintButton from '@/components/PrintButton'
import { formatMoney } from '@/services/pricing'
import { fetchBillingHubEntities } from '@/services/billing-hub-client'
import '@/styles/print.css'

interface PreviewPageProps {
 params: Promise<{ id: string }>
}

export default async function DocumentPreviewA4Page({ params }: PreviewPageProps) {
 const { id } = await params
 const supabase = await createClient()

 // Fetch document with client & profile
 const { data: doc, error } = await supabase
 .from('doc_documents')
 .select(`
 *,
 client:doc_clients(*),
 business_profile:doc_business_profiles(*)
 `)
 .eq('id', id)
 .single()

 if (error || !doc) {
 notFound()
 }

 // Fetch authoritative entity details from Billing Hub
 const entitiesRes = await fetchBillingHubEntities().catch(() => ({ success: false, data: [] }))
 const liveEntity = (entitiesRes.data || []).find(e => 
 doc.currency_code === 'BDT' ? e.entity_code === 'CLTD' : e.entity_code === 'CLLC'
 )

 // Fetch line items
 const { data: lineItems } = await supabase
 .from('doc_line_items')
 .select('*')
 .eq('document_id', id)
 .order('sort_order', { ascending: true })

 // Fetch milestones
 const { data: milestones } = await supabase
 .from('doc_payment_milestones')
 .select('*')
 .eq('document_id', id)
 .order('sort_order', { ascending: true })

 // Fetch signatures
 const { data: signatures } = await supabase
 .from('doc_signatures')
 .select('*')
 .eq('document_id', id)

 const client = Array.isArray(doc.client) ? doc.client[0] : doc.client
 const profile = Array.isArray(doc.business_profile) ? doc.business_profile[0] : doc.business_profile
 const sig = signatures && signatures.length > 0 ? signatures[0] : null

 // Calculate pricing total
 const subtotal = (lineItems || []).reduce((acc, i) => acc + Number(i.line_subtotal || 0), 0)

 return (
 <div className="min-h-screen bg-zinc-100 py-8 print:py-0 print:bg-white text-zinc-900">
 {/* Top Floating Print Controls (Non-Printable) */}
 <div className="no-print max-w-[210mm] mx-auto px-4 mb-6 flex items-center justify-between">
 <Link
 href={`/dashboard/documents/${doc.id}`}
 className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1.5"
 >
 <ArrowLeft className="w-4 h-4" /> Back to Document Details
 </Link>
 <PrintButton />
 </div>

 {/* A4 Document Pages Container */}
 <LetterheadPage
 pageNumber={1}
 totalPages={1}
 profileKey={profile?.profile_key || (doc.currency_code === 'BDT' ? 'bd' : 'international')}
 documentNumber={doc.document_number}
 entityDetails={liveEntity ? {
 legal_name: liveEntity.legal_name,
 registered_address: liveEntity.registered_address,
 email: liveEntity.email,
 phone: liveEntity.phone,
 registration_number: liveEntity.registration_number,
 tax_id: liveEntity.tax_id,
 } : undefined}
 >
 {/* Client & Project Summary Box */}
 <div className="grid grid-cols-2 gap-6 bg-zinc-50/80 p-5 rounded-xl border border-zinc-200/80 text-[11px]">
 <div>
 <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-0.5">
 PREPARED FOR
 </span>
 <p className="font-bold text-xs text-zinc-900">{client?.company_name || 'Client'}</p>
 <p className="text-zinc-600">{client?.contact_name}</p>
 <p className="text-zinc-500">{client?.email}</p>
 </div>
 <div>
 <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-0.5">
 ENGAGEMENT DETAILS
 </span>
 <p className="font-bold text-xs text-zinc-900">{doc.project_name}</p>
 <p className="text-zinc-600 capitalize">Type: {doc.document_type}</p>
 <p className="text-zinc-500 font-medium">Currency: {doc.currency_code} ({doc.currency_code === 'BDT' ? '৳ BDT' : '$ USD'})</p>
 </div>
 </div>

 {/* Title */}
 <div className="space-y-2">
 <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{doc.title}</h1>
 <div className="w-10 h-1 bg-[#9B1C22]" />
 </div>

 {/* Deliverables / Pricing Table */}
 {lineItems && lineItems.length > 0 && (
 <div className="space-y-3 pt-2">
 <h3 className="font-bold text-xs text-zinc-900 uppercase tracking-wider">
 Itemized Deliverables &amp; Investment
 </h3>
 <table className="w-full text-left text-[10px] border border-gray-200 rounded">
 <thead className="bg-zinc-50 text-zinc-600 border-b border-gray-200">
 <tr>
 <th className="p-2">Description</th>
 <th className="p-2 w-16 text-center">Qty</th>
 <th className="p-2 w-24 text-right">Unit Rate</th>
 <th className="p-2 w-28 text-right">Amount</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-100">
 {lineItems.map((item, idx) => (
 <tr key={idx} className="avoid-break">
 <td className="p-2 font-medium">{item.description}</td>
 <td className="p-2 text-center text-zinc-500">{item.quantity}</td>
 <td className="p-2 text-right text-zinc-500">{formatMoney(Number(item.unit_price), doc.currency_code)}</td>
 <td className="p-2 text-right font-semibold text-zinc-900">{formatMoney(Number(item.line_subtotal), doc.currency_code)}</td>
 </tr>
 ))}
 </tbody>
 <tfoot className="bg-zinc-50/70 border-t border-gray-200 font-bold text-[10px]">
 <tr>
 <td colSpan={3} className="p-2 text-right">Total Investment:</td>
 <td className="p-2 text-right text-[#9B1C22]">{formatMoney(subtotal, doc.currency_code)}</td>
 </tr>
 </tfoot>
 </table>
 </div>
 )}

 {/* Payment Milestones */}
 {milestones && milestones.length > 0 && (
 <div className="space-y-2 pt-2">
 <h3 className="font-bold text-xs text-zinc-900 uppercase tracking-wider">
 Payment Schedule
 </h3>
 <div className="grid grid-cols-2 gap-3">
 {milestones.map((m, idx) => (
 <div key={idx} className="p-2.5 bg-zinc-50 border border-zinc-200 rounded text-[10px] space-y-0.5">
 <span className="font-bold text-zinc-900 block">{m.label}</span>
 <span className="text-[#9B1C22] font-semibold block">{formatMoney(Number(m.amount), doc.currency_code)}</span>
 <span className="text-zinc-500 block text-[9px]">Due: {m.due_condition}</span>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Terms of Engagement */}
 <div className="space-y-2 pt-4 border-t border-gray-100 text-[9px] text-zinc-500 leading-relaxed font-light avoid-break">
 <h4 className="font-bold text-zinc-800 uppercase tracking-wider">TERMS OF ENGAGEMENT</h4>
 <p>1. This document constitutes an official corporate instrument issued by {profile?.legal_entity_name}.</p>
 <p>2. Acceptance authorizes Creatiancy to proceed with deliverables as outlined.</p>
 <p>3. All intellectual property remains the asset of Creatiancy until final milestone settlement.</p>
 </div>

 {/* Dual Signatures Block */}
 <div className="pt-6 border-t border-gray-200 grid grid-cols-2 gap-8 text-[10px] avoid-break">
 <div className="space-y-1.5">
 <span className="text-[8px] uppercase font-bold text-zinc-400 block">ISSUED BY</span>
 <p className="font-bold text-zinc-900">{profile?.legal_entity_name}</p>
 <div className="h-8 flex items-center">
 <span className="font-mono text-[10px] text-[#9B1C22] font-semibold italic">creatiancy authorized</span>
 </div>
 <p className="text-zinc-400 text-[9px]">Authorized Signatory</p>
 </div>

 <div className="space-y-1.5">
 <span className="text-[8px] uppercase font-bold text-zinc-400 block">ACCEPTED &amp; CONFIRMED BY</span>
 <p className="font-bold text-zinc-900">{client?.company_name || 'Client'}</p>
 <div className="h-8 flex items-center">
 {sig ? (
 <span className="font-mono text-[10px] text-emerald-600 font-semibold italic">
 Digitally Signed: {sig.signer_name} ({sig.designation})
 </span>
 ) : (
 <span className="text-zinc-400 italic text-[9px]">Pending Signature</span>
 )}
 </div>
 <p className="text-zinc-400 text-[9px]">Authorized Client Representative</p>
 </div>
 </div>
 </LetterheadPage>
 </div>
 )
}

