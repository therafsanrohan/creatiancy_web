import { createClient } from '@/utils/supabase/server'
import { Inbox, Mail, MessageSquare, Clock, Building2, ExternalLink } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function InboxPage() {
  const supabase = await createClient()

  // Retrieve incoming messages and client inquiries from the database
  const { data: messages } = await supabase
    .from('inquiries')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Communications &amp; Leads
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <Inbox className="w-6 h-6 text-[#9B1C22]" />
            Inbox
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Inbound client contact requests, project briefs, and communication logs.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 font-semibold border border-zinc-200">
            Total Inquiries: {messages?.length || 0}
          </span>
        </div>
      </div>

      {/* Messages Table */}
      <div className="bg-white border border-gray-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFDF9] text-zinc-500 border-b border-gray-200/80 font-medium uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-3.5">Sender / Organization</th>
                <th className="px-6 py-3.5">Contact Email</th>
                <th className="px-6 py-3.5">Project Scope</th>
                <th className="px-6 py-3.5">Budget</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {messages?.map((msg) => (
                <tr key={msg.id} className="hover:bg-zinc-50/60 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-zinc-900">{msg.name}</p>
                    {msg.company && (
                      <p className="text-zinc-500 text-[11px] flex items-center gap-1 mt-0.5">
                        <Building2 className="w-3 h-3 text-zinc-400" />
                        {msg.company}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <a
                      href={`mailto:${msg.email}`}
                      className="text-[#9B1C22] font-medium hover:underline inline-flex items-center gap-1"
                    >
                      <Mail className="w-3 h-3" />
                      {msg.email}
                    </a>
                  </td>
                  <td className="px-6 py-4 text-zinc-700 font-medium">
                    {msg.project_type || 'General Engagement'}
                  </td>
                  <td className="px-6 py-4 font-mono font-semibold text-zinc-800">
                    {msg.estimated_budget || 'Custom'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      msg.status === 'New'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                    }`}>
                      {msg.status || 'Received'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-zinc-500 whitespace-nowrap">
                    <span className="flex items-center justify-end gap-1 text-[11px]">
                      <Clock className="w-3 h-3 text-zinc-400" />
                      {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                    </span>
                  </td>
                </tr>
              ))}

              {(!messages || messages.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-zinc-400">
                    <Inbox className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
                    <p className="font-medium text-zinc-600">No incoming messages in the inbox yet.</p>
                    <p className="text-[11px] mt-0.5 text-zinc-400">New leads from the contact form will appear here automatically.</p>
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

