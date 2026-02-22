# AI Integration Quick Start

## Step 1: Install OpenAI SDK

```bash
npm install openai
```

## Step 2: Get API Key

1. Go to https://platform.openai.com/api-keys
2. Create a new API key
3. Copy the key

## Step 3: Add to Environment Variables

Add to your `.env` file:

```env
OPENAI_API_KEY=sk-your-key-here
```

## Step 4: Test the Integration

The AI recommendation system is already set up! You can test it by:

### Option A: Using the API directly

```bash
curl -X POST http://localhost:3000/api/v1/ai/recommendations \
  -H "Content-Type: application/json" \
  -H "Cookie: your-auth-cookie" \
  -d '{
    "preferences": {
      "budget": 1000,
      "location": "San Francisco",
      "bedrooms": 1,
      "amenities": ["parking", "laundry"]
    }
  }'
```

### Option B: Add to your frontend

Add this component to your rooms page:

```tsx
// components/AIRecommendations.tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sparkles } from 'lucide-react'

export function AIRecommendations() {
  const [loading, setLoading] = useState(false)
  const [recommendations, setRecommendations] = useState<any[]>([])

  const getRecommendations = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/v1/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preferences: {
            budget: 1000,
            location: 'San Francisco',
            bedrooms: 1,
            amenities: ['parking', 'laundry'],
          },
        }),
      })
      const data = await response.json()
      setRecommendations(data.recommendations)
    } catch (error) {
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <Button onClick={getRecommendations} disabled={loading}>
        <Sparkles className="w-4 h-4 mr-2" />
        {loading ? 'Finding matches...' : 'Get AI Recommendations'}
      </Button>
      
      {recommendations.length > 0 && (
        <div className="mt-4">
          <h3>Recommended Rooms:</h3>
          {recommendations.map((rec, idx) => (
            <div key={idx} className="border p-4 mt-2">
              <p>Match Score: {rec.matchScore}%</p>
              <p>Reasons: {rec.matchReasons.join(', ')}</p>
              <p>{rec.room.title}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
```

## How It Works

1. **With API Key**: Uses GPT-3.5-turbo to intelligently match rooms based on preferences
2. **Without API Key**: Falls back to basic rule-based matching (still works!)

## Cost Estimate

- GPT-3.5-turbo: ~$0.001-0.002 per recommendation request
- For 1000 requests/day: ~$1-2/day
- Free tier: $5 credit when you sign up

## Next Steps

See `AI_INTEGRATION_GUIDE.md` for:
- Chatbot integration
- Image analysis
- Price optimization
- Advanced features

## Troubleshooting

**Error: "OpenAI API key not configured"**
- Make sure you added `OPENAI_API_KEY` to your `.env` file
- Restart your dev server after adding the key

**Error: "Rate limit exceeded"**
- You've hit OpenAI's rate limit
- Wait a few minutes or upgrade your plan
- The system will automatically fall back to basic matching

**No recommendations returned**
- Check that you have rooms in the database with status 'AVAILABLE'
- Try adjusting your preferences (they might be too specific)

