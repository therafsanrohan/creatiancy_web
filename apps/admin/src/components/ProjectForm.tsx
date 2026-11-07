'use client'

import { saveProject, deleteProject } from '../app/dashboard/projects/actions'

export function ProjectForm({ project }: { project?: any }) {
  return (
    <form action={saveProject} className="space-y-8 max-w-3xl">
      {project?.id && <input type="hidden" name="id" value={project.id} />}
      
      <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Title</label>
            <input 
              name="title" 
              defaultValue={project?.title}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Slug</label>
            <input 
              name="slug" 
              defaultValue={project?.slug}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Client</label>
            <input 
              name="client" 
              defaultValue={project?.client}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Sort Order</label>
            <input 
              name="sort_order"
              type="number" 
              defaultValue={project?.sort_order || 0}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Description</label>
          <textarea 
            name="description" 
            defaultValue={project?.description}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Status</label>
          <select 
            name="publish_state" 
            defaultValue={project?.publish_state || 'draft'}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="submit"
          className="px-6 py-2.5 bg-[#9B1C22] text-white rounded-lg font-medium hover:bg-[#801419] transition-colors shadow-sm"
        >
          {project?.id ? 'Update Project' : 'Create Project'}
        </button>

        {project?.id && (
          <button
            type="button"
            onClick={() => {
              if(confirm('Are you sure you want to delete this project?')) {
                deleteProject(project.id)
              }
            }}
            className="px-6 py-2.5 bg-white text-red-600 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors shadow-sm"
          >
            Delete
          </button>
        )}
      </div>
    </form>
  )
}
