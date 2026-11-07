import { createClient } from '@/utils/supabase/server'
import { Inbox, Briefcase, FileText, ArrowRight, Building2, PlusCircle, ExternalLink } from 'lucide-react'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()

  // Fetch quick stats
  const { count: inquiriesCount } = await supabase
    .from('inquiries')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'New')

  const { count: projectsCount } = await supabase
    .from('projects')
    .select('*', { count: 'exact', head: true })

  const { count: insightsCount } = await supabase
    .from('posts')
    .select('*', { count: 'exact', head: true })

  const { count: documentsCount } = await supabase
    .from('doc_documents')
    .select('*', { count: 'exact', head: true })

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Welcome Hero Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">Executive Overview</h2>
          <p className="text-xs sm:text-sm text-gray-600 mt-1">
            Welcome to the Creatiancy administrative command center.
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <Link
            href="/dashboard/documents/new"
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#9B1C22] text-white rounded-lg text-xs sm:text-sm font-medium hover:bg-[#80171C] transition-colors shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Document</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Document Engine */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Documents</span>
            <div className="w-9 h-9 rounded-lg bg-red-50 text-[#9B1C22] flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900">{documentsCount || 0}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Quotations & proposals</p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100">
            <Link
              href="/dashboard/documents"
              className="text-xs font-semibold text-[#9B1C22] hover:underline inline-flex items-center gap-1"
            >
              Document manager <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Inbound Leads / Inbox */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Inbox</span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900">{inquiriesCount || 0}</h3>
            <p className="text-xs text-gray-500 mt-0.5">New client leads</p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100">
            <Link
              href="/dashboard/inbox"
              className="text-xs font-semibold text-amber-700 hover:underline inline-flex items-center gap-1"
            >
              Review leads <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Live Web Portfolio */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Portfolio</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900">{projectsCount || 0}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Live case studies</p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100">
            <Link
              href="/dashboard/projects"
              className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              Manage projects <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Editorial Insights */}
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-xs hover:border-gray-300 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Insights</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl sm:text-3xl font-bold text-gray-900">{insightsCount || 0}</h3>
            <p className="text-xs text-gray-500 mt-0.5">Articles & updates</p>
          </div>
          <div className="mt-4 pt-3 border-t border-gray-100">
            <Link
              href="/dashboard/insights"
              className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              Manage articles <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-red-50 text-[#9B1C22] flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Billing Hub Entities</h4>
              <p className="text-xs text-gray-500">Legal companies, banking details & invoices</p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mb-4 leading-relaxed">
            Synchronized directly with Creatiancy Billing Hub. Review configured legal registration details, routing numbers, and payment instructions.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/dashboard/settings/entities"
              className="text-xs font-semibold text-[#9B1C22] hover:underline inline-flex items-center gap-1"
            >
              View entity directory <ArrowRight className="w-3 h-3" />
            </Link>
            <span className="text-gray-300">•</span>
            <Link
              href="/dashboard/invoices"
              className="text-xs font-semibold text-gray-600 hover:underline inline-flex items-center gap-1"
            >
              Invoices ledger <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-gray-100 text-gray-800 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 text-sm sm:text-base">Document Management Portal</h4>
              <p className="text-xs text-gray-500">Quotation generator & client proposals</p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-gray-600 mb-4 leading-relaxed">
            Generate customized quotations, client agreements, and invoices with real-time VAT, discount logic, and digital signature sign-offs.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/dashboard/documents/new"
              className="text-xs font-semibold text-[#9B1C22] hover:underline inline-flex items-center gap-1"
            >
              Start new document <ArrowRight className="w-3 h-3" />
            </Link>
            <span className="text-gray-300">•</span>
            <Link
              href="/dashboard/documents"
              className="text-xs font-semibold text-gray-600 hover:underline inline-flex items-center gap-1"
            >
              All documents <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
