import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { 
 ArrowLeft, ExternalLink, ShieldAlert, CheckCircle, Clock, 
 Send, RotateCcw, FileDown, Printer, History, AlertTriangle 
} from 'lucide-react'
import DocumentHeaderActions from '@/components/DocumentHeaderActions'
import { formatMoney } from '@/services/pricing'
import { formatDistanceToNow, format } from 'date-fns'

export default async function DocumentDetailPage({
 params,
}: {
 params: Promise<{ id: string }>
}) {
 const { id } = await params
 const supabase = await createClient()

 // 1. Fetch document with client, business profile, and active access link
 const { data: doc, error } = await supabase
 .from('doc_documents')
 .select(`
 *,
 client:doc_clients(*),
 business_profile:doc_business_profiles(*),
 access_link:doc_access_links!fk_doc_documents_active_access(*)
 `)
 .eq('id', id)
 .single()

 if (error || !doc) {
 notFound()
 }

 // 2. Fetch versions
 const { data: versions } = await supabase
 .from('doc_versions')
 .select('*')
 .eq('document_id', id)
 .order('version_number', { ascending: false })

 // 3. Fetch audit events
 const { data: events } = await supabase
 .from('doc_events')
 .select('*')
 .eq('document_id', id)
 .order('created_at', { ascending: false })
 .limit(20)

 // 4. Fetch signatures if signed
 const { data: signatures } = await supabase
 .from('doc_signatures')
 .select('*')
 .eq('document_id', id)

 // 5. Fetch revision requests
 const { data: revisionRequests } = await supabase
 .from('doc_revision_requests')
 .select('*')
 .eq('document_id', id)
 .order('created_at', { ascending: false })

 const client = Array.isArray(doc.client) ? doc.client[0] : doc.client
 const profile = Array.isArray(doc.business_profile) ? doc.business_profile[0] : doc.business_profile
 const accessLink = Array.isArray(doc.access_link) ? doc.access_link[0] : doc.access_link
 const latestVersion = versions && versions.length > 0 ? versions[0] : null
 const pricingTotals = (latestVersion?.content_json as any)?.pricingTotals

 return (
 <div className="space-y-6 max-w-7xl mx-auto">
 {/* Top Bar Navigation */}
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 ">
 <div className="flex items-center gap-3">
 <Link
 href="/dashboard/documents"
 className="p-2 rounded-lg hover:bg-gray-100 text-zinc-600 transition-colors"
 >
 <ArrowLeft className="w-5 h-5" />
 </Link>
 <div>
 <div className="flex items-center gap-3">
 <h2 className="text-xl font-bold tracking-tight text-zinc-900 ">{doc.document_number}</h2>
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold
 ${doc.status === 'signed' || doc.status === 'accepted' ? 'bg-emerald-100 text-emerald-800 ' :
 doc.status === 'published' || doc.status === 'viewed' ? 'bg-blue-100 text-blue-800 ' :
 doc.status === 'revision_requested' ? 'bg-rose-100 text-rose-800 ' :
 'bg-amber-100 text-amber-800 '}`}
 >
 {doc.status.replace('_', ' ')}
 </span>
 </div>
 <p className="text-zinc-500 text-xs mt-0.5">
 {doc.title} &bull; {doc.project_name}
 </p>
 </div>
 </div>

 {/* Action Controls */}
 <DocumentHeaderActions
 documentId={doc.id}
 documentNumber={doc.document_number}
 status={doc.status}
 isArchived={doc.is_archived || false}
 activeAccessId={doc.active_access_id}
 />
 </div>

 {/* Main Grid: 2/3 Content & Details, 1/3 Timeline & Security */}
 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
 {/* Left Column (2 cols) */}
 <div className="lg:col-span-2 space-y-6">
 {/* Metadata Card */}
 <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
 <h3 className="text-sm font-semibold text-zinc-900 border-b border-gray-100 pb-3">
 Document Overview
 </h3>

 <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
 <div>
 <span className="text-zinc-500 block mb-0.5">Issuing Entity</span>
 <span className="font-semibold text-zinc-900 ">{profile?.legal_entity_name || 'Creatiancy'}</span>
 </div>
 <div>
 <span className="text-zinc-500 block mb-0.5">Currency</span>
 <span className="font-semibold text-zinc-900 ">{doc.currency_code} ({doc.currency_code === 'BDT' ? '৳ BDT' : '$ USD'})</span>
 </div>
 <div>
 <span className="text-zinc-500 block mb-0.5">Document Type</span>
 <span className="font-semibold capitalize text-zinc-900 ">{doc.document_type}</span>
 </div>
 <div>
 <span className="text-zinc-500 block mb-0.5">Client Organization</span>
 <span className="font-semibold text-zinc-900 ">{client?.company_name || '-'}</span>
 </div>
 <div>
 <span className="text-zinc-500 block mb-0.5">Contact Person</span>
 <span className="font-semibold text-zinc-900 ">{client?.contact_name || '-'}</span>
 </div>
 <div>
 <span className="text-zinc-500 block mb-0.5">Client Email</span>
 <span className="font-semibold text-zinc-900 ">{client?.email || '-'}</span>
 </div>
 </div>

 {/* Financial Summary (if quotation or proposal with pricing) */}
 {pricingTotals && (
 <div className="mt-4 pt-4 border-t border-gray-100 bg-gray-50 p-4 rounded-lg">
 <div className="flex justify-between items-center text-xs text-zinc-500 mb-1">
 <span>Subtotal</span>
 <span>{formatMoney(pricingTotals.subtotal, doc.currency_code)}</span>
 </div>
 {pricingTotals.discountTotal > 0 && (
 <div className="flex justify-between items-center text-xs text-rose-600 mb-1">
 <span>Discount</span>
 <span>-{formatMoney(pricingTotals.discountTotal, doc.currency_code)}</span>
 </div>
 )}
 {pricingTotals.taxTotal > 0 && (
 <div className="flex justify-between items-center text-xs text-zinc-500 mb-1">
 <span>Taxes</span>
 <span>+{formatMoney(pricingTotals.taxTotal, doc.currency_code)}</span>
 </div>
 )}
 <div className="flex justify-between items-center text-sm font-bold text-zinc-900 pt-2 border-t border-gray-200 ">
 <span>Grand Total</span>
 <span className="text-[#9B1C22]">{formatMoney(pricingTotals.grandTotal, doc.currency_code)}</span>
 </div>
 </div>
 )}
 </div>

 {/* Pending Revision Requests Alert (if any) */}
 {revisionRequests && revisionRequests.length > 0 && (
 <div className="bg-rose-50 border border-rose-200 rounded-xl p-5 shadow-sm space-y-3">
 <div className="flex items-center gap-2 text-rose-700 font-semibold text-sm">
 <AlertTriangle className="w-4 h-4" />
 Client Revision Requests ({revisionRequests.length})
 </div>
 <div className="space-y-2">
 {revisionRequests.map((rev) => (
 <div key={rev.id} className="bg-white p-3 rounded-lg border border-rose-100 text-xs">
 <div className="flex justify-between text-zinc-500 mb-1">
 <span className="font-medium text-zinc-800 ">{rev.client_name || 'Client'} ({rev.client_email})</span>
 <span>{formatDistanceToNow(new Date(rev.created_at), { addSuffix: true })}</span>
 </div>
 <p className="text-zinc-700 font-mono text-[11px] bg-zinc-50 p-2 rounded">
 "{rev.message}"
 </p>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Digital Signature Evidence (if signed) */}
 {signatures && signatures.length > 0 && (
 <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 shadow-sm space-y-3">
 <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
 <CheckCircle className="w-4 h-4" />
 Digital Signature Recorded
 </div>
 {signatures.map((sig) => (
 <div key={sig.id} className="bg-white p-4 rounded-lg border border-emerald-100 text-xs space-y-2">
 <div className="grid grid-cols-2 gap-2">
 <div>
 <span className="text-zinc-500 block">Signer Name</span>
 <span className="font-semibold text-zinc-900 ">{sig.signer_name}</span>
 </div>
 <div>
 <span className="text-zinc-500 block">Designation</span>
 <span className="font-semibold text-zinc-900 ">{sig.designation}</span>
 </div>
 <div>
 <span className="text-zinc-500 block">Verification Method</span>
 <span className="font-mono text-[11px] text-zinc-600 ">{sig.verification_method}</span>
 </div>
 <div>
 <span className="text-zinc-500 block">Signed At</span>
 <span className="text-zinc-600 ">{format(new Date(sig.signed_at), 'PPP pp')}</span>
 </div>
 </div>
 <div className="pt-2 border-t border-gray-100 ">
 <span className="text-[10px] text-zinc-400 block font-mono">Idempotency Key: {sig.idempotency_key}</span>
 </div>
 </div>
 ))}
 </div>
 )}

 {/* Version History Table */}
 <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
 <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
 <History className="w-4 h-4 text-zinc-500" />
 Published Version Snapshots
 </h3>

 <div className="divide-y divide-gray-100 text-xs">
 {versions?.map((v) => (
 <div key={v.id} className="py-3 flex items-center justify-between">
 <div>
 <span className="font-bold text-zinc-900 mr-2">Version {v.version_number}</span>
 <span className="font-mono text-[11px] text-zinc-400">Hash: {v.document_hash.substring(0, 16)}...</span>
 </div>
 <div className="text-zinc-500">
 {format(new Date(v.published_at), 'MMM d, yyyy h:mm a')}
 </div>
 </div>
 ))}
 {(!versions || versions.length === 0) && (
 <p className="text-zinc-400 py-3">No frozen versions yet. Document is in draft state.</p>
 )}
 </div>
 </div>
 </div>

 {/* Right Column: Public Access & Audit Timeline (1 col) */}
 <div className="space-y-6">
 {/* Public Access Link Card */}
 <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
 <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Public Client Access</h3>
 
 {doc.status !== 'draft' ? (
 <div className="space-y-3 text-xs">
 <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 ">
 <div className="flex items-center justify-between text-zinc-500 mb-1">
 <span>Link Status</span>
 <span className={`font-semibold ${accessLink?.revoked_at ? 'text-rose-600' : 'text-emerald-600'}`}>
 {accessLink?.revoked_at ? 'Revoked' : 'Active'}
 </span>
 </div>
 <div className="flex items-center justify-between text-zinc-500">
 <span>Expires At</span>
 <span>{doc.expires_at ? format(new Date(doc.expires_at), 'MMM d, yyyy') : 'No Expiry'}</span>
 </div>
 </div>

 <div className="pt-2">
 <p className="text-[11px] text-zinc-400 mb-2 leading-relaxed">
 Clients access this document via secure bearer token. For security, raw tokens are displayed upon publication and cannot be retrieved from plaintext storage.
 </p>
 </div>
 </div>
 ) : (
 <p className="text-xs text-zinc-400">
 Publish this draft to generate a secure, high-entropy public bearer link for the client.
 </p>
 )}
 </div>

 {/* Audit Event Timeline */}
 <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
 <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Activity & Audit Timeline</h3>

 <div className="space-y-3 text-xs">
 {events?.map((ev) => (
 <div key={ev.id} className="flex gap-2.5 items-start">
 <div className="w-2 h-2 rounded-full bg-[#9B1C22] mt-1.5 flex-shrink-0" />
 <div className="flex-1">
 <p className="font-medium text-zinc-800 ">
 {ev.event_type.replace(/_/g, ' ')}
 </p>
 <p className="text-[11px] text-zinc-400">
 by {ev.actor_type} &bull; {formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}
 </p>
 </div>
 </div>
 ))}

 {(!events || events.length === 0) && (
 <p className="text-zinc-400 text-xs">No activity recorded yet.</p>
 )}
 </div>
 </div>
 </div>
 </div>
 </div>
 )
}

