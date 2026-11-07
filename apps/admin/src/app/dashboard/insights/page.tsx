import { createClient } from '@/utils/supabase/server'
import { Plus, FileText, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function InsightsPage() {
  const supabase = await createClient()

  const { data: posts } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Live Web Editorial
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#9B1C22]" />
            Insights &amp; Articles
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Publish strategic essays, engineering deep dives, and perspectives for the Creatiancy journal.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/insights/new"
            className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New Insight
          </Link>
        </div>
      </div>

      {/* Insights Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFDF9] text-gray-500 border-b border-gray-200 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">Title &amp; URL Slug</th>
                <th className="px-6 py-4">Publish State</th>
                <th className="px-6 py-4">Published Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {posts?.map((post) => (
                <tr key={post.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-6 py-4 font-medium">
                    <div className="font-bold text-gray-900 text-sm">{post.title}</div>
                    <span className="text-xs text-gray-400 font-mono">/{post.slug}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        post.state === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : post.state === 'draft'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {post.state}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-xs">
                    {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/dashboard/insights/${post.id}`}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                      Edit Article <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}

              {(!posts || posts.length === 0) && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                    No articles found. Click "New Insight" to draft one.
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
