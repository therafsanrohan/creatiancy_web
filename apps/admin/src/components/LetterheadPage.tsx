import React from 'react'

interface LetterheadPageProps {
  children: React.ReactNode
  pageNumber?: number
  totalPages?: number
  profileKey: 'bd' | 'international'
  documentNumber: string
  isFirstPage?: boolean
  entityDetails?: {
    legal_name?: string
    registered_address?: string
    email?: string
    phone?: string
    registration_number?: string
    tax_id?: string
  }
}

export default function LetterheadPage({
  children,
  pageNumber = 1,
  totalPages = 1,
  profileKey,
  documentNumber,
  isFirstPage = true,
  entityDetails,
}: LetterheadPageProps) {
  const isBd = profileKey === 'bd'
  const legalName = entityDetails?.legal_name || (isBd ? 'Creatiancy Limited' : 'Creatiancy LLC')
  const address = entityDetails?.registered_address || (isBd ? 'House 12, Road 4, Banani, Dhaka 1213' : '16192 Coastal Highway, Lewes, DE 19958')
  const email = entityDetails?.email || (isBd ? 'contact@creatiancy.com' : 'intl@creatiancy.com')
  const phone = entityDetails?.phone || (isBd ? '+880 1700 000000' : '+1 302 000 0000')
  const regNumber = entityDetails?.registration_number || (isBd ? 'TRAD/DSCC/000000/2026' : 'State of Formation: Delaware')
  const taxId = entityDetails?.tax_id || (isBd ? 'BIN: 000-000-000-0000' : 'EIN: 00-0000000')

  return (
    <div className="print-page relative w-[210mm] min-h-[297mm] mx-auto bg-white text-[#1E1E1E] p-[20mm] box-border overflow-hidden flex flex-col justify-between shadow-sm my-6 print:my-0 print:shadow-none print:w-full print:min-h-screen">
      {/* Official Vector Letterhead Background Artwork (SVG Graphic Layer) */}
      <div 
        className="absolute inset-0 pointer-events-none z-0 overflow-hidden" 
        aria-hidden="true"
      >
        <img
          src="/letterhead.svg"
          alt=""
          className="w-full h-full object-cover object-center print:w-[210mm] print:h-[297mm]"
        />
      </div>

      {/* Top Header Geometry with Dynamic Reference Info */}
      <header className="relative z-10 flex justify-between items-start border-b border-gray-200/80 pb-6 mb-6">
        <div>
          {/* Official Brand SVG Vector Logo */}
          <div className="h-8 flex items-center">
            <img 
              src="/creatiancy-logo.svg" 
              alt="Creatiancy" 
              className="h-7 w-auto object-contain" 
            />
          </div>
          <p className="text-[9px] uppercase tracking-widest text-zinc-400 font-semibold mt-1">
            Creative Technology &amp; Brand Authority
          </p>
        </div>

        <div className="text-right text-[10px] text-zinc-500 space-y-0.5 font-light">
          <p className="font-semibold text-zinc-900">
            {legalName}
          </p>
          <p>{address}</p>
          <p>{email} &bull; {phone}</p>
          <p className="font-mono text-[9px] text-zinc-400 font-medium">Ref: {documentNumber}</p>
        </div>
      </header>

      {/* Main Page Safe-Area Content */}
      <div className="relative z-10 flex-1 space-y-6 text-xs leading-relaxed">
        {children}
      </div>

      {/* Footer Geometry with Legal & Pagination Metadata */}
      <footer className="relative z-10 pt-6 border-t border-gray-200/80 flex justify-between items-end text-[9px] text-zinc-400 mt-6">
        <div className="space-y-0.5">
          <p className="font-semibold text-zinc-600">
            Registration: {regNumber} &bull; Tax: {taxId}
          </p>
          <p>www.creatiancy.com &bull; All Rights Reserved</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono">
            Page {pageNumber} of {totalPages}
          </span>
        </div>
      </footer>
    </div>
  )
}

