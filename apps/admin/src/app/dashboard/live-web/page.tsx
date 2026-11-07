import Link from 'next/link'
import { Globe, Briefcase, FileText, ArrowRight, ExternalLink, Sparkles } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default function LiveWebOverviewPage() {
  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Website Architecture &amp; Content Management
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-[#9B1C22]" />
            Live Web Management
          </h1>
          <p className="text-sm text-zinc-500 mt-1 max-w-2xl">
            Manage public website assets, portfolio case studies, and editorial insights deployed on creatiancy.com.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="https://creatiancy.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-white border border-gray-200 hover:border-zinc-300 text-zinc-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
          >
            Visit Live Site
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Portfolio / Case Studies Module */}
        <div className="bg-white border border-gray-200/90 rounded-2xl p-6 shadow-xs hover:border-[#9B1C22]/60 transition-all space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#9B1C22] flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#1E1E1E]">Portfolio &amp; Case Studies</h3>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                Publish and update client showcase projects, client brand identities, visual assets, and tech stack tags displayed on the main portfolio.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <Link
              href="/dashboard/projects/new"
              className="text-xs font-semibold text-zinc-600 hover:text-zinc-900"
            >
              + New Case Study
            </Link>
            <Link
              href="/dashboard/projects"
              className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
            >
              Manage Portfolio <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Insights / Editorial Articles Module */}
        <div className="bg-white border border-gray-200/90 rounded-2xl p-6 shadow-xs hover:border-[#9B1C22]/60 transition-all space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#9B1C22] flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#1E1E1E]">Editorial Insights &amp; Articles</h3>
              <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                Author strategic thought leadership essays, design engineering deep-dives, and company news featured in the Creatiancy journal.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <Link
              href="/dashboard/insights/new"
              className="text-xs font-semibold text-zinc-600 hover:text-zinc-900"
            >
              + Write Insight
            </Link>
            <Link
              href="/dashboard/insights"
              className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
            >
              Manage Articles <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Production Guidelines Notice */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 text-xs text-zinc-600 space-y-2">
        <div className="flex items-center gap-2 font-bold text-zinc-900">
          <Sparkles className="w-4 h-4 text-[#9B1C22]" />
          Production Sync Note
        </div>
        <p className="leading-relaxed">
          Updates made to Portfolio and Insights publish directly to the high-performance public website engine with ISR revalidation. No database schema or backend modifications are performed.
        </p>
      </div>
    </div>
  )
}

