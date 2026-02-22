/**
 * AI-powered natural language search
 * 
 * Converts natural language queries into structured search parameters
 * Uses Anthropic Claude for natural language understanding
 */

import Anthropic from '@anthropic-ai/sdk'

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    })
  : null

export interface SearchFilters {
  priceRange?: { min?: number; max?: number }
  location?: string
  bedrooms?: number
  amenities?: string[]
  city?: string
}

/**
 * Enhance search query with AI to extract structured filters
 */
export async function enhanceSearchQuery(
  userQuery: string
): Promise<{
  keywords: string[]
  filters: SearchFilters
  originalQuery: string
}> {
  if (!anthropic) {
    // Fallback: extract basic keywords
    return {
      keywords: userQuery.split(/\s+/).filter(w => w.length > 2),
      filters: {},
      originalQuery: userQuery,
    }
  }

  try {
    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5', // Fast and cost-effective
      max_tokens: 1024,
      system: `You are a room rental search assistant. Extract search parameters from user queries.
      Return JSON with: keywords (array of important words), filters (object with priceRange {min, max}, location, city, bedrooms, amenities array).
      
      Examples:
      - "affordable room near campus with parking under $1000"
      Returns: {"keywords": ["affordable", "campus", "parking"], "filters": {"priceRange": {"max": 1000}, "amenities": ["parking"]}}
      
      - "2 bedroom apartment in downtown San Francisco for $1500-2000"
      Returns: {"keywords": ["downtown", "San Francisco"], "filters": {"bedrooms": 2, "city": "San Francisco", "priceRange": {"min": 1500, "max": 2000}}}
      
      - "quiet room with wifi and laundry in Brooklyn"
      Returns: {"keywords": ["quiet"], "filters": {"location": "Brooklyn", "amenities": ["WiFi", "Laundry"]}}
      
      Only extract clear, explicit information. Return valid JSON only.`,
      messages: [
        {
          role: 'user',
          content: userQuery,
        },
      ],
      temperature: 0.3,
    })

    const content = message.content[0]
    const text = content.type === 'text' ? content.text : ''
    
    // Extract JSON from response (handle markdown code blocks)
    let jsonText = text.trim()
    if (jsonText.includes('```')) {
      const match = jsonText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/)
      if (match) {
        jsonText = match[1]
      }
    }
    
    const response = JSON.parse(jsonText || '{}')
    
    return {
      keywords: response.keywords || [],
      filters: response.filters || {},
      originalQuery: userQuery,
    }
  } catch (error) {
    console.error('Error enhancing search query:', error)
    // Fallback to basic keyword extraction
    return {
      keywords: userQuery.split(/\s+/).filter(w => w.length > 2),
      filters: {},
      originalQuery: userQuery,
    }
  }
}

/**
 * Extract price from text (fallback method)
 */
export function extractPriceFromText(text: string): { min?: number; max?: number } | null {
  const pricePatterns = [
    /under\s+\$?(\d+)/i,
    /below\s+\$?(\d+)/i,
    /less\s+than\s+\$?(\d+)/i,
    /\$?(\d+)\s*-\s*\$?(\d+)/,
    /between\s+\$?(\d+)\s+and\s+\$?(\d+)/i,
    /\$?(\d+)\s+to\s+\$?(\d+)/i,
  ]

  for (const pattern of pricePatterns) {
    const match = text.match(pattern)
    if (match) {
      if (match[2]) {
        return { min: parseInt(match[1]), max: parseInt(match[2]) }
      }
      return { max: parseInt(match[1]) }
    }
  }

  return null
}

/**
 * Extract location from text (fallback method)
 */
export function extractLocationFromText(text: string): string | null {
  const locationPatterns = [
    /in\s+([A-Z][a-zA-Z\s]+)/,
    /near\s+([A-Z][a-zA-Z\s]+)/,
    /at\s+([A-Z][a-zA-Z\s]+)/,
  ]

  for (const pattern of locationPatterns) {
    const match = text.match(pattern)
    if (match && match[1]) {
      return match[1].trim()
    }
  }

  return null
}

