import { NextRequest, NextResponse } from 'next/server'
import { enhanceSearchQuery } from '@/lib/ai/search'

/**
 * POST /api/v1/ai/search
 * Enhance natural language search query
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { query } = body

    if (!query || typeof query !== 'string') {
      return NextResponse.json(
        { error: 'Query is required' },
        { status: 400 }
      )
    }

    const enhanced = await enhanceSearchQuery(query)

    return NextResponse.json({
      ...enhanced,
      aiEnabled: !!process.env.ANTHROPIC_API_KEY,
    })
  } catch (error: any) {
    console.error('Error enhancing search:', error)
    return NextResponse.json(
      {
        error: 'Failed to enhance search',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined,
      },
      { status: 500 }
    )
  }
}

