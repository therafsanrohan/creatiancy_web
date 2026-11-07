'use client'

import { saveInsight, deleteInsight } from '../app/dashboard/insights/actions'
import { MediaUpload } from './MediaUpload'

export function InsightForm({ insight }: { insight?: any }) {
  return (
    <form action={saveInsight} className="space-y-8 max-w-3xl">
      {insight?.id && <input type="hidden" name="id" value={insight.id} />}
      
      <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Title</label>
            <input 
              name="title" 
              defaultValue={insight?.title}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Slug</label>
            <input 
              name="slug" 
              defaultValue={insight?.slug}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Status</label>
          <select 
            name="state" 
            defaultValue={insight?.state || 'draft'}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#9B1C22] focus:border-[#9B1C22] bg-white text-gray-900"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">Cover Image</label>
          <MediaUpload folder="creatiancy/insights" onUpload={(result) => {
            console.log('Uploaded image', result)
            // In a real implementation, you would store result.public_id or result.secure_url in a hidden field
            // or update the component state to show a preview.
          }} />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="submit"
          className="px-6 py-2.5 bg-[#9B1C22] text-white rounded-lg font-medium hover:bg-[#801419] transition-colors shadow-sm"
        >
          {insight?.id ? 'Update Insight' : 'Create Insight'}
        </button>

        {insight?.id && (
          <button
            type="button"
            onClick={() => {
              if(confirm('Are you sure you want to delete this insight?')) {
                deleteInsight(insight.id)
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
