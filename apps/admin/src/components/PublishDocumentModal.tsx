'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Send, CheckCircle2, Copy, ExternalLink, X, AlertCircle } from 'lucide-react'

interface PublishDocumentModalProps {
 documentId: string
 documentNumber: string
 isOpen: boolean
 onClose: () => void
}

export default function PublishDocumentModal({
 documentId,
 documentNumber,
 isOpen,
 onClose,
}: PublishDocumentModalProps) {
 const router = useRouter()
 const [expiresInDays, setExpiresInDays] = useState<number>(30)
 const [otpPolicy, setOtpPolicy] = useState<'none' | 'optional' | 'mandatory'>('none')
 const [loading, setLoading] = useState<boolean>(false)
 const [error, setError] = useState<string | null>(null)
 const [publishedUrl, setPublishedUrl] = useState<string | null>(null)
 const [copied, setCopied] = useState<boolean>(false)

 if (!isOpen) return null

 const handlePublish = async () => {
 setLoading(true)
 setError(null)

 try {
 const res = await fetch(`/api/admin/documents/${documentId}/publish`, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({
 expires_in_days: expiresInDays,
 otp_policy: otpPolicy,
 allowed_actions: ['view', 'download', 'print', 'revision', 'accept', 'sign'],
 }),
 })

 const data = await res.json()
 if (!res.ok) {
 throw new Error(data.error?.message || 'Failed to publish document')
 }

 const fullUrl = `${window.location.origin}${data.publicUrl}`
 setPublishedUrl(fullUrl)
 } catch (err: any) {
 setError(err.message || 'Error publishing document')
 } finally {
 setLoading(false)
 }
 }

 const handleCopyLink = () => {
 if (!publishedUrl) return
 navigator.clipboard.writeText(publishedUrl)
 setCopied(true)
 setTimeout(() => setCopied(false), 2500)
 }

 return (
 <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
 <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-gray-100 ">
 <div className="flex items-center justify-between">
 <div>
 <h3 className="text-base font-bold text-zinc-900 ">
 {publishedUrl ? 'Document Published!' : 'Publish & Generate Client Link'}
 </h3>
 <p className="text-xs text-zinc-500 mt-0.5">
 Target: <span className="font-semibold text-zinc-800 ">{documentNumber}</span>
 </p>
 </div>
 <button
 type="button"
 onClick={onClose}
 className="p-1 rounded-lg text-zinc-400 hover:text-zinc-700 "
 >
 <X className="w-5 h-5" />
 </button>
 </div>

 {error && (
 <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
 <AlertCircle className="w-4 h-4 flex-shrink-0" />
 <span>{error}</span>
 </div>
 )}

 {publishedUrl ? (
 <div className="space-y-4">
 <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
 <p className="font-bold">Public Bearer Link Generated</p>
 <p className="text-[11px] text-emerald-700 leading-relaxed">
 A high-entropy (256-bit) bearer token was generated. In accordance with security protocol, only its SHA-256 hash has been stored. Copy this link now to share with your client.
 </p>
 </div>

 <div className="space-y-1">
 <label className="block text-[11px] font-semibold text-zinc-500">Public Document URL</label>
 <div className="flex gap-2">
 <input
 type="text"
 readOnly
 value={publishedUrl}
 className="w-full text-xs font-mono p-2.5 rounded-lg border border-gray-200 bg-gray-50 select-all"
 />
 <button
 type="button"
 onClick={handleCopyLink}
 className="px-3 py-2 bg-zinc-900 text-white rounded-lg text-xs font-semibold hover:bg-zinc-800 flex items-center gap-1.5 flex-shrink-0"
 >
 {copied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
 {copied ? 'Copied' : 'Copy'}
 </button>
 </div>
 </div>

 <div className="pt-2 flex justify-between items-center text-xs">
 <a
 href={publishedUrl}
 target="_blank"
 rel="noreferrer"
 className="text-[#9B1C22] hover:underline font-semibold inline-flex items-center gap-1"
 >
 Open in new tab <ExternalLink className="w-3.5 h-3.5" />
 </a>
 <button
 type="button"
 onClick={() => {
 onClose()
 router.refresh()
 }}
 className="px-4 py-2 bg-[#9B1C22] text-white rounded-lg font-semibold hover:bg-[#82151B]"
 >
 Done
 </button>
 </div>
 </div>
 ) : (
 <div className="space-y-4 text-xs">
 <p className="text-zinc-500 leading-relaxed">
 Publishing will freeze the current document content into an immutable version snapshot with a cryptographic integrity hash.
 </p>

 <div>
 <label className="block font-semibold text-zinc-700 mb-1">
 Link Expiry Window
 </label>
 <select
 value={expiresInDays}
 onChange={(e) => setExpiresInDays(parseInt(e.target.value, 10))}
 className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium"
 >
 <option value={7}>7 Days</option>
 <option value={15}>15 Days</option>
 <option value={30}>30 Days (Recommended)</option>
 <option value={60}>60 Days</option>
 <option value={90}>90 Days</option>
 </select>
 </div>

 <div>
 <label className="block font-semibold text-zinc-700 mb-1">
 Security &amp; OTP Policy
 </label>
 <select
 value={otpPolicy}
 onChange={(e) => setOtpPolicy(e.target.value as any)}
 className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium"
 >
 <option value="none">Standard Bearer Token (No login required)</option>
 <option value="optional">Optional OTP Verification</option>
 <option value="mandatory">Mandatory Email OTP Verification</option>
 </select>
 </div>

 <div className="flex justify-end gap-2 pt-2 font-semibold">
 <button
 type="button"
 onClick={onClose}
 className="px-4 py-2 text-zinc-600 hover:bg-gray-100 rounded-lg"
 >
 Cancel
 </button>
 <button
 type="button"
 onClick={handlePublish}
 disabled={loading}
 className="px-5 py-2 bg-[#9B1C22] hover:bg-[#82151B] disabled:opacity-50 text-white rounded-lg inline-flex items-center gap-1.5 shadow-sm"
 >
 <Send className="w-3.5 h-3.5" />
 {loading ? 'Publishing...' : 'Publish Document'}
 </button>
 </div>
 </div>
 )}
 </div>
 </div>
 )
}

