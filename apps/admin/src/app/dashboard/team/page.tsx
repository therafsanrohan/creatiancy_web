import { createClient } from '@/utils/supabase/server'
import { Users, Shield, Mail, Calendar } from 'lucide-react'
import { format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function TeamPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Access &amp; Permissions
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#9B1C22]" />
            Team &amp; Administrative Personnel
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Authorized staff and administrator accounts with access to the Creatiancy administrative suite.
          </p>
        </div>
      </div>

      <div className="bg-white border border-gray-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-red-50 text-[#9B1C22] flex items-center justify-center font-bold text-lg">
              {user?.email?.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-[#1E1E1E]">{user?.email?.split('@')[0]}</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                  Active Administrator
                </span>
              </div>
              <p className="text-xs text-zinc-500 flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5" />
                {user?.email}
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-zinc-500 hidden sm:block">
            <span className="block text-[11px] text-zinc-400">Authenticated via</span>
            <span className="font-mono text-zinc-700 font-semibold">Supabase Auth Session</span>
          </div>
        </div>

        <div className="p-6 bg-zinc-50/60 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-white rounded-xl border border-zinc-200/80">
            <span className="text-zinc-400 block text-[11px] mb-1">User Identifier</span>
            <span className="font-mono text-[11px] text-zinc-800 font-semibold block truncate">
              {user?.id}
            </span>
          </div>
          <div className="p-4 bg-white rounded-xl border border-zinc-200/80">
            <span className="text-zinc-400 block text-[11px] mb-1">Role &amp; Privilege Tier</span>
            <span className="font-semibold text-zinc-800 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#9B1C22]" />
              Super Admin (Full CRUD)
            </span>
          </div>
          <div className="p-4 bg-white rounded-xl border border-zinc-200/80">
            <span className="text-zinc-400 block text-[11px] mb-1">Last Sign In</span>
            <span className="font-medium text-zinc-800 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" />
              {user?.last_sign_in_at ? format(new Date(user.last_sign_in_at), 'PPP pp') : 'Active now'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

