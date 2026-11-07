import { createClient } from '@/utils/supabase/server'
import { Briefcase, ArrowRight, ExternalLink, Calendar, FileText, CheckCircle2, Clock } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow, format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function InvoicesLedgerPage() {
  const supabase = await createClient()

  // Retrieve published quotations and accepted documents from the database
  const { data: documents } = await supabase
    .from('doc_documents')
    .select(`
      *,
      client:doc_clients(company_name, contact_name, email)
    `)
    .in('document_type', ['quotation', 'agreement'])
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Financial Settlement Ledger
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <Briefcase className="w-6 h-6 text-[#9B1C22]" />
            Invoices &amp; Settlements
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Reconcile quotation totals, payment milestones, and billing snapshots against Creatiancy Billing Hub.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/documents/new"
            className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
          >
            Create Quotation / Invoice
          </Link>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFDF9] text-gray-500 border-b border-gray-200 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">Reference No.</th>
                <th className="px-6 py-4">Client Partner</th>
                <th className="px-6 py-4">Project Engagement</th>
                <th className="px-6 py-4">Currency</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Issued Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {documents?.map((doc) => {
                const clientObj = Array.isArray(doc.client) ? doc.client[0] : doc.client
                return (
                  <tr key={doc.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-gray-900">
                      {doc.document_number}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {clientObj?.company_name || 'Individual Client'}
                    </td>
                    <td className="px-6 py-4 text-gray-700">
                      {doc.project_name || doc.title}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                        {doc.currency_code}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          doc.status === 'accepted' || doc.status === 'signed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : doc.status === 'published'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {format(new Date(doc.created_at), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/dashboard/documents/${doc.id}`}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        Inspect Ledger <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                )
              })}

              {(!documents || documents.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No quotations or billing documents issued yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
