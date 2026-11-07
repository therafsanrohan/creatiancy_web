'use client'

import { Printer } from 'lucide-react'

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="px-4 py-2 bg-[#9B1C22] hover:bg-[#82151B] text-white rounded-lg text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
    >
      <Printer className="w-4 h-4" />
      Print / Export A4 PDF
    </button>
  )
}

