import { createClient } from '@/utils/supabase/server'
import { Plus, Briefcase, ExternalLink, Calendar, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

export const dynamic = 'force-dynamic'

export default async function ProjectsPage() {
  const supabase = await createClient()

  const { data: projects } = await supabase
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B1C22]">
              Live Web Portfolio
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1E1E1E] flex items-center gap-2.5">
            <Briefcase className="w-6 h-6 text-[#9B1C22]" />
            Projects &amp; Case Studies
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage showcase projects, client brand studies, and technical case studies displayed on creatiancy.com.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/projects/new"
            className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            New Project
          </Link>
        </div>
      </div>

      {/* Projects Table */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FBFDF9] text-gray-500 border-b border-gray-200 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4 w-16">Order</th>
                <th className="px-6 py-4">Title &amp; URL Slug</th>
                <th className="px-6 py-4">Client</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Last Updated</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {projects?.map((project) => (
                <tr key={project.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-gray-400">
                    #{project.sort_order ?? 1}
                  </td>
                  <td className="px-6 py-4 font-medium">
                    <div className="font-bold text-gray-900 text-sm">{project.title}</div>
                    <span className="text-xs text-gray-400 font-mono">/{project.slug}</span>
                  </td>
                  <td className="px-6 py-4 text-gray-700 font-medium">
                    {project.client || 'Creatiancy Studio'}
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        project.publish_state === 'published'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : project.publish_state === 'draft'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {project.publish_state}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500 text-xs">
                    {formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/dashboard/projects/${project.id}`}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                    >
                      Edit Project <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}

              {(!projects || projects.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No projects found. Click "New Project" to create one.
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
