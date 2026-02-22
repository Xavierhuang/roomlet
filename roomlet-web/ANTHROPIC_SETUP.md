# Anthropic Claude AI Setup

The application now uses **Anthropic Claude** instead of OpenAI for AI-powered features.

## Setup

### 1. Install Dependencies

The Anthropic SDK is already installed. If you need to reinstall:

```bash
npm install @anthropic-ai/sdk
```

### 2. Add API Key to .env

Add your Anthropic API key to `.env`:

```env
ANTHROPIC_API_KEY=your-anthropic-api-key-here
```

**⚠️ Important:** Never commit your API key to version control. The `.env` file should be in `.gitignore`.

### 3. Restart Dev Server

```bash
# Stop the server (Ctrl+C)
npm run dev
```

## Models Used

- **Claude Haiku 4.5** (`claude-haiku-4-5`) - Used for search and recommendations
  - Fastest model
  - Cost-effective: $1/input MTok, $5/output MTok
  - Great for structured data extraction and matching

## Features Using Claude

1. **Natural Language Search** (`lib/ai/search.ts`)
   - Extracts filters from natural language queries
   - Example: "affordable room near campus with parking under $1000"

2. **Room Recommendations** (`lib/ai/recommendations.ts`)
   - Matches rooms to user preferences
   - Provides match scores and reasons

## API Endpoints

- `POST /api/v1/ai/search` - Natural language search enhancement
- `POST /api/v1/ai/recommendations` - AI-powered room recommendations

## Fallback Behavior

If `ANTHROPIC_API_KEY` is not set:
- Search falls back to basic keyword extraction
- Recommendations fall back to basic matching algorithm
- No errors, all features still work

## Cost Considerations

**Claude Haiku 4.5 Pricing:**
- Input: $1 per 1M tokens
- Output: $5 per 1M tokens

**Estimated Costs:**
- Average search query: ~200-300 tokens → ~$0.0002-0.0003
- Average recommendation: ~500-800 tokens → ~$0.0005-0.0008

**Very affordable!** Much cheaper than GPT-4, and Haiku is fast.

## Testing

1. Add API key to `.env`
2. Restart dev server
3. Go to `/rooms` page
4. Enable "AI-Powered Search & Recommendations"
5. Try natural language search: "affordable room near campus with parking under $1000"
6. Verify filters are auto-filled
7. Check for AI recommendations with match scores

## Troubleshooting

**"AI features not working"**
- Check that `ANTHROPIC_API_KEY` is set in `.env`
- Restart dev server after adding key
- Check browser console for errors

**"API key invalid"**
- Verify the key starts with `sk-ant-api03-`
- Make sure there are no extra spaces or quotes
- Check Anthropic dashboard for key status

**"Rate limit errors"**
- Claude Haiku has generous rate limits
- If you hit limits, consider caching results
- Check Anthropic dashboard for usage

## Migration from OpenAI

If you were using OpenAI before:
- Remove `OPENAI_API_KEY` from `.env` (optional)
- Add `ANTHROPIC_API_KEY` instead
- All AI features now use Claude
- No code changes needed in your components

## Model Comparison

| Feature | Claude Haiku 4.5 | GPT-3.5-turbo |
|---------|------------------|---------------|
| Speed | Fastest | Fast |
| Cost | $1/$5 per MTok | ~$0.5/$1.5 per MTok |
| Quality | Excellent | Good |
| JSON Mode | Yes | Yes |

Claude Haiku is perfect for structured data extraction and matching tasks!

