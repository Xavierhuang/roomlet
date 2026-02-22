# AI Integration Guide for Roomlet

This guide covers how to integrate AI features into the Roomlet room rental marketplace.

## Table of Contents
1. [Recommended AI Features](#recommended-ai-features)
2. [Setup & Installation](#setup--installation)
3. [Implementation Examples](#implementation-examples)
4. [API Integration](#api-integration)

## Recommended AI Features

### 1. **Smart Room Recommendations** ⭐ (High Priority)
- Match renters with rooms based on preferences, budget, location, and lifestyle
- Use embeddings to find similar rooms
- Personalize search results

### 2. **AI-Powered Search** ⭐ (High Priority)
- Natural language search (e.g., "affordable room near campus with parking")
- Semantic search beyond keyword matching
- Auto-complete suggestions

### 3. **Chatbot/Assistant** ⭐ (High Priority)
- Answer common questions about listings
- Help users find rooms
- Assist with booking process

### 4. **Image Analysis** (Medium Priority)
- Verify room photos are legitimate
- Auto-detect amenities from images
- Generate image descriptions

### 5. **Price Optimization** (Medium Priority)
- Suggest optimal pricing for room owners
- Market analysis and price recommendations

### 6. **Fraud Detection** (High Priority)
- Detect suspicious listings
- Identify fake reviews
- Flag potential scams

### 7. **Content Generation** (Low Priority)
- Auto-generate room descriptions
- Improve listing quality
- SEO optimization

## Setup & Installation

### Option 1: OpenAI (Recommended for Quick Start)

```bash
npm install openai
```

Add to `.env`:
```env
OPENAI_API_KEY=your_openai_api_key_here
```

### Option 2: Anthropic Claude

```bash
npm install @anthropic-ai/sdk
```

Add to `.env`:
```env
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

### Option 3: Google Gemini (Free Tier Available)

```bash
npm install @google/generative-ai
```

Add to `.env`:
```env
GOOGLE_AI_API_KEY=your_google_ai_api_key_here
```

## Implementation Examples

### 1. Smart Room Recommendations

**File: `lib/ai/recommendations.ts`**

```typescript
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

interface RoomPreferences {
  budget?: number
  location?: string
  bedrooms?: number
  amenities?: string[]
  lifestyle?: string
}

export async function getRoomRecommendations(
  preferences: RoomPreferences,
  availableRooms: any[]
): Promise<any[]> {
  // Create embeddings for user preferences
  const preferenceText = `
    Budget: ${preferences.budget || 'flexible'}
    Location: ${preferences.location || 'any'}
    Bedrooms: ${preferences.bedrooms || 'any'}
    Amenities: ${preferences.amenities?.join(', ') || 'none'}
    Lifestyle: ${preferences.lifestyle || 'standard'}
  `

  const preferenceEmbedding = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: preferenceText,
  })

  // Create embeddings for each room
  const roomEmbeddings = await Promise.all(
    availableRooms.map(async (room) => {
      const roomText = `
        ${room.title} ${room.description}
        Price: ${room.price}
        Location: ${room.address} ${room.city}
        Bedrooms: ${room.bedrooms}
        Amenities: ${room.amenities?.join(', ') || 'none'}
      `
      const embedding = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: roomText,
      })
      return {
        room,
        embedding: embedding.data[0].embedding,
      }
    })
  )

  // Calculate similarity scores
  const preferenceVector = preferenceEmbedding.data[0].embedding
  const scoredRooms = roomEmbeddings.map(({ room, embedding }) => {
    const similarity = cosineSimilarity(preferenceVector, embedding)
    return { room, score: similarity }
  })

  // Sort by score and return top matches
  return scoredRooms
    .sort((a, b) => b.score - a.score)
    .map(({ room }) => room)
}

function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
  return dotProduct / (magnitudeA * magnitudeB)
}
```

### 2. AI-Powered Search

**File: `lib/ai/search.ts`**

```typescript
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function enhanceSearchQuery(
  userQuery: string
): Promise<{
  keywords: string[]
  filters: {
    priceRange?: { min?: number; max?: number }
    location?: string
    bedrooms?: number
    amenities?: string[]
  }
}> {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      {
        role: 'system',
        content: `You are a room rental search assistant. Extract search parameters from user queries.
        Return JSON with: keywords (array), filters (object with priceRange, location, bedrooms, amenities).
        Example: "affordable room near campus with parking under $1000"
        Returns: {
          "keywords": ["affordable", "campus", "parking"],
          "filters": {
            "priceRange": { "max": 1000 },
            "amenities": ["parking"]
          }
        }`,
      },
      {
        role: 'user',
        content: userQuery,
      },
    ],
    response_format: { type: 'json_object' },
  })

  return JSON.parse(completion.choices[0].message.content || '{}')
}
```

### 3. Chatbot/Assistant

**File: `lib/ai/chatbot.ts`**

```typescript
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function getChatbotResponse(
  userMessage: string,
  context?: {
    availableRooms?: any[]
    userPreferences?: any
    conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>
  }
): Promise<string> {
  const systemPrompt = `You are a helpful assistant for Roomlet, a room rental marketplace.
  Help users find rooms, answer questions about listings, and guide them through the booking process.
  Be friendly, concise, and helpful. If asked about specific rooms, use the provided room data.`

  const messages: any[] = [
    { role: 'system', content: systemPrompt },
    ...(context?.conversationHistory || []),
    { role: 'user', content: userMessage },
  ]

  if (context?.availableRooms && context.availableRooms.length > 0) {
    messages[0].content += `\n\nAvailable rooms: ${JSON.stringify(
      context.availableRooms.slice(0, 5)
    )}`
  }

  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages,
    temperature: 0.7,
    max_tokens: 500,
  })

  return completion.choices[0].message.content || "I'm sorry, I couldn't process that request."
}
```

### 4. Image Analysis

**File: `lib/ai/image-analysis.ts`**

```typescript
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function analyzeRoomImage(imageUrl: string): Promise<{
  amenities: string[]
  roomType: string
  quality: 'good' | 'poor' | 'suspicious'
  description: string
}> {
  const response = await openai.chat.completions.create({
    model: 'gpt-4-vision-preview',
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `Analyze this room image. Identify:
            1. Amenities visible (parking, laundry, furniture, etc.)
            2. Room type (bedroom, shared space, etc.)
            3. Image quality and if it looks legitimate
            4. A brief description
            
            Return JSON format.`,
          },
          {
            type: 'image_url',
            image_url: { url: imageUrl },
          },
        ],
      },
    ],
    response_format: { type: 'json_object' },
    max_tokens: 500,
  })

  return JSON.parse(response.choices[0].message.content || '{}')
}
```

### 5. Price Optimization

**File: `lib/ai/pricing.ts`**

```typescript
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function suggestRoomPrice(roomData: {
  address: string
  city: string
  bedrooms: number
  bathrooms: number
  squareFeet?: number
  amenities: string[]
  similarRooms?: Array<{ price: number; address: string }>
}): Promise<{
  suggestedPrice: number
  priceRange: { min: number; max: number }
  reasoning: string
}> {
  const prompt = `Based on this room data, suggest an optimal rental price:
  Location: ${roomData.address}, ${roomData.city}
  Bedrooms: ${roomData.bedrooms}
  Bathrooms: ${roomData.bathrooms}
  Square Feet: ${roomData.squareFeet || 'unknown'}
  Amenities: ${roomData.amenities.join(', ')}
  ${roomData.similarRooms ? `Similar rooms in area: ${JSON.stringify(roomData.similarRooms)}` : ''}
  
  Return JSON with suggestedPrice, priceRange (min/max), and reasoning.`

  const completion = await openai.chat.completions.create({
    model: 'gpt-4-turbo-preview',
    messages: [
      {
        role: 'system',
        content: 'You are a real estate pricing expert. Provide accurate, market-based price suggestions.',
      },
      { role: 'user', content: prompt },
    ],
    response_format: { type: 'json_object' },
  })

  return JSON.parse(completion.choices[0].message.content || '{}')
}
```

## API Integration

### Create API Route for AI Features

**File: `app/api/v1/ai/recommendations/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { getRoomRecommendations } from '@/lib/ai/recommendations'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    
    // Get available rooms
    const rooms = await prisma.roomListing.findMany({
      where: { status: 'AVAILABLE' },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            rating: true,
          },
        },
      },
    })

    // Get AI recommendations
    const recommendations = await getRoomRecommendations(body.preferences, rooms)

    return NextResponse.json({ recommendations })
  } catch (error: any) {
    console.error('Error getting recommendations:', error)
    return NextResponse.json(
      { error: 'Failed to get recommendations' },
      { status: 500 }
    )
  }
}
```

**File: `app/api/v1/ai/chat/route.ts`**

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { getChatbotResponse } from '@/lib/ai/chatbot'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req).catch(() => null)
    const body = await req.json()
    const { message, conversationHistory } = body

    const response = await getChatbotResponse(message, {
      conversationHistory,
    })

    return NextResponse.json({ response })
  } catch (error: any) {
    console.error('Error getting chatbot response:', error)
    return NextResponse.json(
      { error: 'Failed to get response' },
      { status: 500 }
    )
  }
}
```

## Frontend Integration

### Add AI Search Component

**File: `components/AISearch.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { Search, Sparkles } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function AISearch({ onSearch }: { onSearch: (query: string) => void }) {
  const [query, setQuery] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)

  const handleSearch = async () => {
    setIsProcessing(true)
    try {
      // Enhance query with AI
      const response = await fetch('/api/v1/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })
      const data = await response.json()
      onSearch(data.enhancedQuery || query)
    } catch (error) {
      onSearch(query) // Fallback to regular search
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="relative">
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Describe your ideal room... (e.g., affordable room near campus with parking)"
        className="pr-20"
        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
      />
      <Button
        onClick={handleSearch}
        disabled={isProcessing}
        className="absolute right-2 top-1/2 -translate-y-1/2"
        size="sm"
      >
        <Sparkles className="w-4 h-4 mr-1" />
        AI Search
      </Button>
    </div>
  )
}
```

## Environment Variables

Add to `.env`:

```env
# AI Configuration
OPENAI_API_KEY=sk-your-key-here
# OR
ANTHROPIC_API_KEY=your-key-here
# OR
GOOGLE_AI_API_KEY=your-key-here

# Optional: Rate limiting for AI calls
AI_RATE_LIMIT_PER_USER=50
AI_RATE_LIMIT_PER_DAY=1000
```

## Cost Considerations

- **OpenAI**: ~$0.10-0.30 per 1K tokens (GPT-4), $0.0001 per 1K tokens (embeddings)
- **Anthropic Claude**: Similar pricing to OpenAI
- **Google Gemini**: Free tier available, then pay-as-you-go

**Tips to reduce costs:**
- Cache embeddings for rooms (update only when room changes)
- Use smaller models for simple tasks (GPT-3.5-turbo instead of GPT-4)
- Implement rate limiting
- Batch requests when possible

## Next Steps

1. Choose your AI provider (OpenAI recommended for quick start)
2. Install the SDK: `npm install openai`
3. Add API key to `.env`
4. Start with one feature (recommendations or chatbot)
5. Test thoroughly before deploying
6. Monitor costs and usage

## Security Considerations

- Never expose API keys in client-side code
- Always validate and sanitize user inputs
- Implement rate limiting
- Cache responses when appropriate
- Log AI usage for monitoring

