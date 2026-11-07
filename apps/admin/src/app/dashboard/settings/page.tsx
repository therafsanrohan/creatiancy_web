import Link from 'next/link'
import { Building2, Settings, ShieldCheck, ArrowRight, Database, Lock, Globe } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default function SettingsOverviewPage() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-gray-200 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
            System Administration
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[#9B1C22]" />
          Settings &amp; Corporate Directories
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure issuing business entities, review corporate banking credentials, and manage system integrations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Business Entities & Banking Directory Card */}
        <Link
          href="/dashboard/settings/entities"
          className="p-6 bg-white border border-gray-200 rounded-2xl hover:border-[#9B1C22]/60 transition-all shadow-xs space-y-4 group flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-[#9B1C22] flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-gray-900 flex items-center justify-between">
                Business Entities &amp; Banking Directory
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#9B1C22] transition-colors" />
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Live legal entities, bank routing coordinates, and invoice payment instructions retrieved directly from Creatiancy Billing Hub.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-gray-100 text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Authoritative Single Source of Truth
          </div>
        </Link>

        {/* Security & Access Management Card */}
        <div className="p-6 bg-white border border-gray-200 rounded-2xl shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center font-bold">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-gray-900">
                Security &amp; Cryptography Protocols
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Client documents are protected with 256-bit unguessable tokens, SHA-256 integrity hashes, salted audit trails, and immutable version snapshots.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-gray-100 text-[11px] font-semibold text-gray-600 flex items-center gap-1.5 font-mono">
            <span>TLS 1.3 • Supabase RLS Protected</span>
          </div>
        </div>
      </div>
    </div>
  )
}
