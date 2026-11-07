import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { calculateDocumentPricing } from '@/services/pricing'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, { status: 401 })
    }

    const { data: doc, error } = await supabase
      .from('doc_documents')
      .select('*, client:doc_clients(*), profile:doc_business_profiles(*), line_items:doc_line_items(*), milestones:doc_payment_milestones(*)')
      .eq('id', id)
      .single()

    if (error || !doc) {
      return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Document not found' } }, { status: 404 })
    }

    const pricing = calculateDocumentPricing(doc.currency_code, doc.line_items || [])

    return NextResponse.json({
      success: true,
      document: doc,
      pricing,
    })
  } catch (err: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: err.message } }, { status: 500 })
  }
}

