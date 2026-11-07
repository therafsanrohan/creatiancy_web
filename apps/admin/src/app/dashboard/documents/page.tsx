import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import { Plus, Search, FileText, CheckCircle2, Clock, AlertCircle, Eye, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface PageProps {
  searchParams: Promise<{
    type?: string
    status?: string
    search?: string
    profile?: string
    page?: string
  }>
}

export const dynamic = 'force-dynamic'

export default async function DocumentsPage({ searchParams }: PageProps) {
  const params = await searchParams
  const supabase = await createClient()

  const currentPage = Math.max(1, parseInt(params.page || '1', 10))
  const pageSize = 15
  const from = (currentPage - 1) * pageSize
  const to = from + pageSize - 1

  // Base query with count
  let query = supabase
    .from('doc_documents')
    .select(`
      *,
      client:doc_clients(company_name, contact_name, email),
      business_profile:doc_business_profiles(display_name, currency_code)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })

  // Filters
  const showArchived = params.status === 'archived'
  if (showArchived) {
    query = query.eq('is_archived', true)
  } else {
    query = query.eq('is_archived', false)
  }

  if (params.type) {
    query = query.eq('document_type', params.type)
  }
  if (params.status && !showArchived) {
    if (params.status === 'sent') {
      query = query.in('status', ['published', 'viewed'])
    } else if (params.status === 'completed') {
      query = query.in('status', ['accepted', 'signed'])
    } else {
      query = query.eq('status', params.status)
    }
  }
  if (params.profile) {
    query = query.eq('currency_code', params.profile.toUpperCase())
  }
  if (params.search) {
    query = query.or(`title.ilike.%${params.search}%,document_number.ilike.%${params.search}%,project_name.ilike.%${params.search}%`)
  }

  // Range pagination
  query = query.range(from, to)

  const { data: documents, count: filteredCount } = await query

  // Calculate status counts across entire dataset
  const { data: allDocs } = await supabase.from('doc_documents').select('status')
  const statusCounts = (allDocs || []).reduce((acc: Record<string, number>, doc: { status: string }) => {
    acc[doc.status] = (acc[doc.status] || 0) + 1
    return acc
  }, {})

  const totalCount = allDocs?.length || 0
  const draftCount = statusCounts['draft'] || 0
  const sentCount = (statusCounts['published'] || 0) + (statusCounts['viewed'] || 0)
  const acceptedCount = (statusCounts['accepted'] || 0) + (statusCounts['signed'] || 0)
  const revisionCount = statusCounts['revision_requested'] || 0
  const expiredCount = (statusCounts['expired'] || 0) + (statusCounts['revoked'] || 0)

  const totalPages = Math.ceil((filteredCount || 0) / pageSize)

  const statusTabs = [
    { label: 'All Documents', value: '', count: totalCount, icon: FileText },
    { label: 'Drafts', value: 'draft', count: draftCount, icon: Clock },
    { label: 'Sent / Viewed', value: 'sent', count: sentCount, icon: Eye },
    { label: 'Accepted & Signed', value: 'completed', count: acceptedCount, icon: CheckCircle2 },
    { label: 'Revision Requested', value: 'revision_requested', count: revisionCount, icon: AlertCircle },
    { label: 'Expired / Revoked', value: 'expired', count: expiredCount, icon: Clock },
  ]

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Document Management Engine
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#9B1C22]" />
            Client Document Portal
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Create, manage, track, and issue client proposals, quotations, NDAs, and agreements.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/settings/entities"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-gray-200 hover:border-gray-300 text-gray-700 rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            Business Entities
          </Link>
          <Link
            href="/dashboard/documents/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Create Document
          </Link>
        </div>
      </div>

      {/* Status Metric Filter Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statusTabs.map((tab) => {
          const isActive = (params.status || '') === tab.value
          const Icon = tab.icon

          return (
            <Link
              key={tab.label}
              href={`/dashboard/documents?${new URLSearchParams({
                ...(params.type ? { type: params.type } : {}),
                ...(params.profile ? { profile: params.profile } : {}),
                ...(params.search ? { search: params.search } : {}),
                ...(tab.value ? { status: tab.value } : {}),
              }).toString()}`}
              className={`p-3.5 rounded-xl border transition-all ${
                isActive 
                  ? 'bg-white border-[#9B1C22] shadow-xs ring-1 ring-[#9B1C22]/20' 
                  : 'bg-white border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between text-gray-500 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#9B1C22]' : 'text-gray-400'}`} />
              </div>
              <div className="text-2xl font-bold text-gray-900">{tab.count}</div>
            </Link>
          )
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form className="relative flex-1" method="get">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          {params.status && <input type="hidden" name="status" value={params.status} />}
          {params.type && <input type="hidden" name="type" value={params.type} />}
          {params.profile && <input type="hidden" name="profile" value={params.profile} />}
          <input
            type="text"
            name="search"
            defaultValue={params.search || ''}
            placeholder="Search by document number, title, or project..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-hidden focus:ring-1 focus:ring-[#9B1C22]"
          />
        </form>

        {/* Document Type Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'All Types', value: '' },
            { label: 'Proposals', value: 'proposal' },
            { label: 'Quotations', value: 'quotation' },
            { label: 'NDAs', value: 'nda' },
            { label: 'Agreements', value: 'agreement' },
          ].map((item) => {
            const isActive = (params.type || '') === item.value

            return (
              <Link
                key={item.label}
                href={`/dashboard/documents?${new URLSearchParams({
                  ...(params.status ? { status: params.status } : {}),
                  ...(params.profile ? { profile: params.profile } : {}),
                  ...(params.search ? { search: params.search } : {}),
                  ...(item.value ? { type: item.value } : {}),
                }).toString()}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  isActive
                    ? 'bg-gray-900 text-white border-gray-900'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </div>

        {/* Currency Filter */}
        <div className="flex items-center gap-1.5 border-l border-gray-200 pl-3">
          <Link
            href={`/dashboard/documents?${new URLSearchParams({
              ...(params.status ? { status: params.status } : {}),
              ...(params.type ? { type: params.type } : {}),
              ...(params.search ? { search: params.search } : {}),
              ...(params.profile === 'bdt' ? {} : { profile: 'bdt' }),
            }).toString()}`}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              params.profile === 'bdt'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-white text-gray-600 border-gray-200'
            }`}
          >
            ৳ BDT
          </Link>
          <Link
            href={`/dashboard/documents?${new URLSearchParams({
              ...(params.status ? { status: params.status } : {}),
              ...(params.type ? { type: params.type } : {}),
              ...(params.search ? { search: params.search } : {}),
              ...(params.profile === 'usd' ? {} : { profile: 'usd' }),
            }).toString()}`}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              params.profile === 'usd'
                ? 'bg-blue-50 text-blue-800 border-blue-300'
                : 'bg-white text-gray-600 border-gray-200'
            }`}
          >
            $ USD
          </Link>
        </div>
      </div>

      {/* Main Documents Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFDF9] text-gray-500 border-b border-gray-200 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">Document</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Entity &amp; Currency</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Created</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {documents?.map((doc) => {
                const clientObj = Array.isArray(doc.client) ? doc.client[0] : doc.client
                const profileObj = Array.isArray(doc.business_profile) ? doc.business_profile[0] : doc.business_profile

                return (
                  <tr key={doc.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-medium">
                      <div className="text-gray-900 font-bold text-sm">{doc.document_number}</div>
                      <div className="text-xs text-gray-500 truncate max-w-[220px]">{doc.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                        {doc.document_type}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{clientObj?.company_name || 'Individual Client'}</div>
                      <div className="text-[11px] text-gray-400">{clientObj?.contact_name || clientObj?.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-900 font-medium">{profileObj?.display_name || 'Creatiancy'}</div>
                      <div className="text-[11px] font-bold text-gray-500">{doc.currency_code}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          doc.status === 'published' || doc.status === 'viewed'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : doc.status === 'accepted' || doc.status === 'signed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : doc.status === 'revision_requested'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : doc.status === 'expired' || doc.status === 'revoked'
                            ? 'bg-gray-100 text-gray-700'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-xs">
                      {formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/dashboard/documents/${doc.id}`}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                      >
                        View Details <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                )
              })}

              {(!documents || documents.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <FileText className="w-8 h-8 mx-auto text-gray-300 mb-2" />
                    <p className="font-semibold text-gray-700">No documents found</p>
                    <p className="text-xs text-gray-400 mt-1">Create a new document or adjust your filter query.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <div>
              Showing <span className="font-semibold text-gray-800">{from + 1}</span> to{' '}
              <span className="font-semibold text-gray-800">{Math.min(to + 1, filteredCount || 0)}</span> of{' '}
              <span className="font-semibold text-gray-800">{filteredCount}</span> results
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/dashboard/documents?${new URLSearchParams({
                  ...(params.status ? { status: params.status } : {}),
                  ...(params.type ? { type: params.type } : {}),
                  ...(params.search ? { search: params.search } : {}),
                  page: String(currentPage - 1),
                }).toString()}`}
                className={`p-1.5 rounded-lg border border-gray-200 ${
                  currentPage <= 1 ? 'opacity-40 pointer-events-none' : 'hover:bg-gray-50'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </Link>
              <span className="font-semibold text-gray-700">
                {currentPage} / {totalPages}
              </span>
              <Link
                href={`/dashboard/documents?${new URLSearchParams({
                  ...(params.status ? { status: params.status } : {}),
                  ...(params.type ? { type: params.type } : {}),
                  ...(params.search ? { search: params.search } : {}),
                  page: String(currentPage + 1),
                }).toString()}`}
                className={`p-1.5 rounded-lg border border-gray-200 ${
                  currentPage >= totalPages ? 'opacity-40 pointer-events-none' : 'hover:bg-gray-50'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
