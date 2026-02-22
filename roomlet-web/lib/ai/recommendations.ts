/**
 * AI-powered room recommendations
 * 
 * This module provides intelligent room matching based on user preferences.
 * Uses Anthropic Claude for intelligent matching.
 * 
 * Setup:
 * 1. Install: npm install @anthropic-ai/sdk
 * 2. Add to .env: ANTHROPIC_API_KEY=your_key_here
 * 3. Import and use: import { getRoomRecommendations } from '@/lib/ai/recommendations'
 */

import Anthropic from '@anthropic-ai/sdk'

const anthropic = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    })
  : null

export interface RoomPreferences {
  budget?: number
  location?: string
  bedrooms?: number
  bathrooms?: number
  amenities?: string[]
  lifestyle?: string
  maxPrice?: number
  minPrice?: number
}

export interface RoomMatch {
  room: any
  score: number
  reasons: string[]
}

/**
 * Get AI-powered room recommendations based on user preferences
 */
export async function getRoomRecommendations(
  preferences: RoomPreferences,
  availableRooms: any[]
): Promise<RoomMatch[]> {
  if (!anthropic) {
    console.warn('Anthropic API key not configured. Falling back to basic matching.')
    return getBasicRecommendations(preferences, availableRooms)
  }

  if (availableRooms.length === 0) {
    return []
  }

  try {
    // Create a prompt for the AI to match rooms
    const preferenceText = buildPreferenceText(preferences)
    const roomsText = availableRooms
      .slice(0, 20) // Limit to 20 rooms for token efficiency
      .map((room, idx) => formatRoomForAI(room, idx))
      .join('\n\n')

    const prompt = `You are a room rental matching assistant. Match rooms to user preferences.

User Preferences:
${preferenceText}

Available Rooms:
${roomsText}

For each room, provide:
1. A match score (0-100)
2. Reasons why it matches (or doesn't match)

Return a JSON object with a "matches" array. Each match should have:
- "index": the room index (0-based)
- "score": match score (0-100)
- "reasons": array of reason strings

Example format:
{
  "matches": [
    {
      "index": 0,
      "score": 85,
      "reasons": ["Matches budget", "Good location", "Has parking"]
    }
  ]
}`

    const message = await anthropic.messages.create({
      model: 'claude-haiku-4-5', // Fast and cost-effective for recommendations
      max_tokens: 4096,
      system: 'You are a helpful room rental assistant. Analyze room matches and return JSON only. Return a JSON object with a "matches" array containing the results.',
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3, // Lower temperature for more consistent results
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
    const matches = response.matches || response.results || []

    // Map AI results back to rooms
    const results: RoomMatch[] = []
    for (const match of matches) {
      const room = availableRooms[match.index]
      if (room) {
        results.push({
          room,
          score: match.score || 0,
          reasons: match.reasons || [],
        })
      }
    }
    
    return results.sort((a, b) => b.score - a.score)
  } catch (error) {
    console.error('Error getting AI recommendations:', error)
    // Fallback to basic matching
    return getBasicRecommendations(preferences, availableRooms)
  }
}

/**
 * Basic recommendation fallback (no AI required)
 */
function getBasicRecommendations(
  preferences: RoomPreferences,
  availableRooms: any[]
): RoomMatch[] {
  return availableRooms
    .map((room) => {
      let score = 50 // Base score
      const reasons: string[] = []

      // Budget matching
      if (preferences.budget && room.price) {
        if (room.price <= preferences.budget) {
          score += 20
          reasons.push('Within budget')
        } else if (room.price <= preferences.budget * 1.2) {
          score += 10
          reasons.push('Slightly over budget')
        } else {
          score -= 20
          reasons.push('Over budget')
        }
      }

      // Location matching
      if (preferences.location && room.city) {
        const locationMatch = room.city
          .toLowerCase()
          .includes(preferences.location.toLowerCase())
        if (locationMatch) {
          score += 15
          reasons.push('Location matches')
        }
      }

      // Bedroom matching
      if (preferences.bedrooms && room.bedrooms) {
        if (room.bedrooms === preferences.bedrooms) {
          score += 15
          reasons.push('Exact bedroom match')
        } else if (Math.abs(room.bedrooms - preferences.bedrooms) === 1) {
          score += 5
          reasons.push('Close bedroom match')
        }
      }

      // Amenity matching
      if (preferences.amenities && preferences.amenities.length > 0 && room.amenities) {
        const roomAmenities = Array.isArray(room.amenities)
          ? room.amenities
          : []
        const matchedAmenities = preferences.amenities.filter((amenity) =>
          roomAmenities.some(
            (r: string) => r.toLowerCase().includes(amenity.toLowerCase())
          )
        )
        if (matchedAmenities.length > 0) {
          score += matchedAmenities.length * 5
          reasons.push(`Has ${matchedAmenities.length} preferred amenities`)
        }
      }

      return {
        room,
        score: Math.max(0, Math.min(100, score)),
        reasons,
      }
    })
    .sort((a, b) => b.score - a.score)
}

function buildPreferenceText(preferences: RoomPreferences): string {
  const parts: string[] = []
  if (preferences.budget) parts.push(`Budget: $${preferences.budget}/month`)
  if (preferences.minPrice && preferences.maxPrice)
    parts.push(`Price Range: $${preferences.minPrice} - $${preferences.maxPrice}/month`)
  if (preferences.location) parts.push(`Preferred Location: ${preferences.location}`)
  if (preferences.bedrooms) parts.push(`Bedrooms: ${preferences.bedrooms}`)
  if (preferences.bathrooms) parts.push(`Bathrooms: ${preferences.bathrooms}`)
  if (preferences.amenities && preferences.amenities.length > 0)
    parts.push(`Required Amenities: ${preferences.amenities.join(', ')}`)
  if (preferences.lifestyle) parts.push(`Lifestyle: ${preferences.lifestyle}`)
  return parts.join('\n') || 'No specific preferences'
}

function formatRoomForAI(room: any, index: number): string {
  return `Room ${index}:
- Title: ${room.title || 'Untitled'}
- Price: $${room.price || 'N/A'}/month
- Location: ${room.address || ''} ${room.city || ''} ${room.state || ''}
- Bedrooms: ${room.bedrooms || 'N/A'}
- Bathrooms: ${room.bathrooms || 'N/A'}
- Amenities: ${Array.isArray(room.amenities) ? room.amenities.join(', ') : 'None'}
- Description: ${(room.description || '').substring(0, 200)}`
}

