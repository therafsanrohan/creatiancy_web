'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
 Printer, Send, Edit3, ArrowLeft, ArrowRight, CheckCircle2, 
 Copy, Archive, RotateCcw, Link2, ShieldAlert, Check, AlertCircle 
} from 'lucide-react'
import PublishDocumentModal from './PublishDocumentModal'

interface DocumentHeaderActionsProps {
 documentId: string
 documentNumber: string
 status: string
 isArchived?: boolean
 activeAccessId?: string | null
}

export default function DocumentHeaderActions({
 documentId,
 documentNumber,
 status,
 isArchived = false,
 activeAccessId = null,
}: DocumentHeaderActionsProps) {
 const router = useRouter()
 const [isPublishModalOpen, setIsPublishModalOpen] = useState(false)
 const [actionLoading, setActionLoading] = useState<string | null>(null)
 const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

 // 1. Duplicate Document
 const handleDuplicate = async () => {
 if (!confirm(`Create a cloned duplicate of ${documentNumber}?`)) return
 setActionLoading('duplicate')
 setActionFeedback(null)

 try {
 const res = await fetch(`/api/admin/documents/${documentId}/duplicate`, {
 method: 'POST',
 })
 const data = await res.json()
 if (!res.ok) throw new Error(data.error?.message || 'Failed to duplicate document')

 setActionFeedback({ type: 'success', message: 'Duplicated successfully!' })
 router.push(`/dashboard/documents/${data.document.id}`)
 } catch (err: any) {
 setActionFeedback({ type: 'error', message: err.message || 'Duplication failed' })
 } finally {
 setActionLoading(null)
 }
 }

 // 2. Archive / Restore
 const handleToggleArchive = async () => {
 const isRestoring = isArchived
 const confirmPrompt = isRestoring 
 ? `Restore ${documentNumber} from archives?` 
 : `Archive ${documentNumber}? It will be hidden from the active list.`

 if (!confirm(confirmPrompt)) return

 setActionLoading(isRestoring ? 'restore' : 'archive')
 setActionFeedback(null)

 try {
 const endpoint = isRestoring ? 'restore' : 'archive'
 const res = await fetch(`/api/admin/documents/${documentId}/${endpoint}`, {
 method: 'POST',
 })
 const data = await res.json()
 if (!res.ok) throw new Error(data.error?.message || 'Archive operation failed')

 setActionFeedback({ 
 type: 'success', 
 message: isRestoring ? 'Document restored!' : 'Document archived!' 
 })
 router.refresh()
 } catch (err: any) {
 setActionFeedback({ type: 'error', message: err.message || 'Action failed' })
 } finally {
 setActionLoading(null)
 }
 }

 // 3. Revoke Active Public Link
 const handleRevokeLink = async () => {
 if (!confirm(`Revoke public access for ${documentNumber}? Clients will no longer be able to view it using existing links.`)) return
 setActionLoading('revoke')
 setActionFeedback(null)

 try {
 const res = await fetch(`/api/admin/documents/${documentId}/revoke-link`, {
 method: 'POST',
 })
 const data = await res.json()
 if (!res.ok) throw new Error(data.error?.message || 'Failed to revoke link')

 setActionFeedback({ type: 'success', message: 'Public link revoked!' })
 router.refresh()
 } catch (err: any) {
 setActionFeedback({ type: 'error', message: err.message || 'Revocation failed' })
 } finally {
 setActionLoading(null)
 }
 }

 // 4. Generate Replacement Link
 const handleGenerateNewLink = async () => {
 setActionLoading('new-link')
 setActionFeedback(null)

 try {
 const res = await fetch(`/api/admin/documents/${documentId}/new-link`, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({ expiresInDays: 30 }),
 })
 const data = await res.json()
 if (!res.ok) throw new Error(data.error?.message || 'Failed to generate link')

 if (data.publicUrl) {
 await navigator.clipboard.writeText(data.publicUrl).catch(() => {})
 }
 setActionFeedback({ type: 'success', message: 'New link created & copied to clipboard!' })
 router.refresh()
 } catch (err: any) {
 setActionFeedback({ type: 'error', message: err.message || 'Link creation failed' })
 } finally {
 setActionLoading(null)
 }
 }

 // 5. Billing Handoff
 const handleBillingHandoff = async () => {
 if (!confirm('Transfer this accepted document to Billing Hub for invoice generation?')) return

 setActionLoading('handoff')
 setActionFeedback(null)

 try {
 const res = await fetch(`/api/admin/documents/${documentId}/billing-handoff`, {
 method: 'POST',
 })
 const data = await res.json()

 if (!res.ok) {
 throw new Error(data.error?.message || 'Failed to transfer to Billing Hub')
 }

 setActionFeedback({ 
 type: 'success', 
 message: data.message || `Transferred as ${data.invoiceReference}` 
 })
 router.refresh()
 } catch (err: any) {
 setActionFeedback({ type: 'error', message: err.message || 'Handoff error' })
 } finally {
 setActionLoading(null)
 }
 }

 return (
 <>
 <div className="flex flex-wrap items-center gap-2">
 {/* Feedback pill */}
 {actionFeedback && (
 <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border flex items-center gap-1 ${
 actionFeedback.type === 'success' 
 ? 'text-emerald-700 bg-emerald-50 border-emerald-200 ' 
 : 'text-rose-700 bg-rose-50 border-rose-200 '
 }`}>
 {actionFeedback.type === 'success' ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
 {actionFeedback.message}
 </span>
 )}

 {/* Draft Actions */}
 {status === 'draft' ? (
 <>
 <Link
 href={`/dashboard/documents/${documentId}/edit`}
 className="px-3.5 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-zinc-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
 >
 <Edit3 className="w-3.5 h-3.5 text-zinc-500" />
 Edit Draft
 </Link>
 <button
 type="button"
 onClick={() => setIsPublishModalOpen(true)}
 className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
 >
 <Send className="w-3.5 h-3.5" />
 Publish Document
 </button>
 </>
 ) : (
 <>
 <Link
 href={`/dashboard/documents/${documentId}/preview`}
 className="px-3 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-zinc-800 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
 >
 <Printer className="w-3.5 h-3.5 text-zinc-500" />
 Print / A4 View
 </Link>

 {/* Link Management Actions */}
 {activeAccessId ? (
 <button
 type="button"
 onClick={handleRevokeLink}
 disabled={actionLoading === 'revoke'}
 className="px-3 py-2 bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
 >
 <ShieldAlert className="w-3.5 h-3.5" />
 {actionLoading === 'revoke' ? 'Revoking...' : 'Revoke Link'}
 </button>
 ) : (
 <button
 type="button"
 onClick={handleGenerateNewLink}
 disabled={actionLoading === 'new-link'}
 className="px-3 py-2 bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
 >
 <Link2 className="w-3.5 h-3.5" />
 {actionLoading === 'new-link' ? 'Generating...' : 'New Public Link'}
 </button>
 )}

 {/* Accepted & Signed Handoff to Billing */}
 {(status === 'accepted' || status === 'signed') && (
 <button
 type="button"
 onClick={handleBillingHandoff}
 disabled={actionLoading === 'handoff'}
 className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
 >
 <ArrowRight className="w-3.5 h-3.5" />
 {actionLoading === 'handoff' ? 'Transferring...' : 'Send to Billing Hub'}
 </button>
 )}
 </>
 )}

 {/* Global Duplicate Action */}
 <button
 type="button"
 onClick={handleDuplicate}
 disabled={actionLoading === 'duplicate'}
 className="px-3 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-zinc-700 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
 >
 <Copy className="w-3.5 h-3.5 text-zinc-500" />
 {actionLoading === 'duplicate' ? 'Duplicating...' : 'Duplicate'}
 </button>

 {/* Global Archive / Restore Action */}
 <button
 type="button"
 onClick={handleToggleArchive}
 disabled={actionLoading === 'archive' || actionLoading === 'restore'}
 className={`px-3 py-2 border rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
 isArchived
 ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
 : 'bg-white border-gray-200 hover:bg-gray-50 text-zinc-700 '
 }`}
 >
 {isArchived ? (
 <>
 <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
 {actionLoading === 'restore' ? 'Restoring...' : 'Restore'}
 </>
 ) : (
 <>
 <Archive className="w-3.5 h-3.5 text-zinc-500" />
 {actionLoading === 'archive' ? 'Archiving...' : 'Archive'}
 </>
 )}
 </button>
 </div>

 <PublishDocumentModal
 documentId={documentId}
 documentNumber={documentNumber}
 isOpen={isPublishModalOpen}
 onClose={() => setIsPublishModalOpen(false)}
 />
 </>
 )
}
