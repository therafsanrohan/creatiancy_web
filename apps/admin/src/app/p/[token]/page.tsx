import { createClient } from '@/utils/supabase/server'
import { DocumentService } from '@/services/documents'
import PublicDocumentViewer from '@/components/PublicDocumentViewer'
import { notFound } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import Link from 'next/link'

interface PublicPageProps {
  params: Promise<{ token: string }>
}

export default async function PublicDocumentPage({ params }: PublicPageProps) {
  const { token } = await params
  const supabase = await createClient()
  const docService = new DocumentService(supabase)

  const result = await docService.resolvePublicDocument(token)

  if ('error' in result) {
    return (
      <div className="min-h-screen bg-[#FBFDF9] flex items-center justify-center p-6 text-center font-sans">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-zinc-900 tracking-tight">
            Document Unavailable
          </h1>
          <p className="text-xs text-zinc-500 leading-relaxed">
            {result.message || 'This document link may have expired, been revoked, or is invalid.'}
          </p>
          <div className="pt-2">
            <a
              href="mailto:contact@creatiancy.com"
              className="text-xs font-semibold text-[#9B1C22] hover:underline"
            >
              Contact Creatiancy Support
            </a>
          </div>
        </div>
      </div>
    )
  }

  return <PublicDocumentViewer token={token} data={result as any} />
}

