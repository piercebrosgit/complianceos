import { NextResponse } from 'next/server'
import { DOCUMENT_CATEGORIES } from '@/lib/grc/config/document-categories'

export async function GET() {
  return NextResponse.json(DOCUMENT_CATEGORIES)
}
