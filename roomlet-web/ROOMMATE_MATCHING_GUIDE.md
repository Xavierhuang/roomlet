# Roommate Matching System Implementation Guide

## Overview

This document describes the roommate matching system implementation for Roomlet. The system uses a sophisticated compatibility algorithm to match renters with room listings based on lifestyle preferences, housing needs, and social compatibility.

## What Has Been Implemented

### 1. Database Schema ✅

Added new Prisma models:

- **UserProfile**: Stores user's lifestyle vector, housing needs, preferences, and compatibility vector
- **CurrentRoommate**: Stores existing roommates in a listing with their lifestyle vectors
- **Match**: Tracks matches between users and listings with compatibility scores and interaction status
- **Verification**: Tracks verification records for users

**Key Fields:**
- `lifestyleVector` (JSON): All lifestyle preferences (cleanliness, noise, sleep schedule, etc.)
- `housingNeeds` (JSON): Budget, locations, room requirements
- `preferences` (JSON): Dealbreakers and top priorities
- `compatibilityVector` (JSON): 15-dimensional vector for fast similarity search
- `idealRoommate` (JSON): Listing owner's ideal roommate preferences

### 2. Compatibility Algorithm ✅

**Location:** `lib/matching/compatibility.ts`

**Features:**
- **Dealbreaker Check**: Binary pass/fail based on critical incompatibilities
- **Lifestyle Score** (0-35 points): Cleanliness, noise, sleep schedule, social preferences
- **Housing Fit Score** (0-15 points): Budget, location, room requirements
- **Social Score** (0-10 points): Relationship expectations, hangout frequency, shared meals
- **Base Score**: 40 points for passing dealbreakers
- **Total Score**: 0-100 compatibility score

**Match Tiers:**
- Exceptional: 95+
- Great: 85-94
- Good: 75-84
- Decent: 65-74
- Possible: <65

**Output:**
- Overall compatibility score
- Breakdown by category
- Match reasons (why it's a good match)
- Potential friction points (areas to discuss)

### 3. API Endpoints ✅

#### Profile Management
- `GET /api/v1/matching/profile` - Get user's matching profile
- `POST /api/v1/matching/profile` - Create/update matching profile

#### Matching
- `GET /api/v1/matching/matches` - Get user's matches (sorted by compatibility)
- `POST /api/v1/matching/matches` - Like or pass on a listing

## Next Steps: UI Implementation

### 1. Onboarding Flow

Create a multi-step onboarding form to collect:

**Step 1: Housing Basics** (1 min)
- Budget range (min/max)
- Preferred neighborhoods
- Room type preference (private/shared/either)
- Bathroom preference
- Furnished preference

**Step 2: Lifestyle Questions** (2 mins)
- Cleanliness (1-5 scale)
- Noise tolerance (1-5 scale)
- Sleep schedule (early/normal/night-owl/late-night/varies)
- Guest frequency (1-5 scale)
- Party hosting frequency (1-5 scale)
- Socialness (1-5 scale)
- Roommate relationship preference (best-friends/friendly-social/friendly-independent/cordial/private)

**Step 3: Dealbreakers & Priorities** (1 min)
- Select dealbreakers (smoking, pets, loud parties, messy, opposite schedule)
- Top priorities (compatibility, price, location, etc.)

**Step 4: About You** (1 min)
- Age
- Occupation
- Work schedule
- Bio

**Step 5: Photos & Bio** (2 mins)
- Upload profile photo
- Write bio

**Files to Create:**
- `app/onboarding/page.tsx` - Main onboarding page
- `components/onboarding/OnboardingWizard.tsx` - Multi-step wizard
- `components/onboarding/HousingBasicsStep.tsx`
- `components/onboarding/LifestyleStep.tsx`
- `components/onboarding/DealbreakersStep.tsx`
- `components/onboarding/AboutYouStep.tsx`
- `components/onboarding/PhotosStep.tsx`

### 2. Matching Discovery UI

**Files to Create:**
- `app/matches/page.tsx` - Main matches/discovery page
- `components/matching/MatchCard.tsx` - Display individual match
- `components/matching/MatchDetails.tsx` - Detailed match view
- `components/matching/CompatibilityBreakdown.tsx` - Show compatibility score breakdown
- `components/matching/LikePassButtons.tsx` - Like/pass actions

**Features:**
- Swipeable cards (like Tinder)
- Filter by compatibility tier
- View match reasons
- See potential friction points
- Schedule viewing
- Message owner

### 3. Room Listing Updates

When owners create listings, they should be able to:
- Add current roommates with their lifestyle vectors
- Set ideal roommate preferences
- The system will automatically calculate compatibility vectors

**Files to Update:**
- `components/RoomCreateForm.tsx` - Add roommate matching fields
- `app/api/v1/rooms/route.ts` - Save ideal roommate and current roommates

## Database Migration

To apply the schema changes:

```bash
# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# Or create a migration
npx prisma migrate dev --name add_roommate_matching
```

## Usage Examples

### Creating a User Profile

```typescript
const response = await fetch('/api/v1/matching/profile', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    lifestyleVector: {
      cleanlinessScore: 4,
      noiseLevel: 2,
      guestOpenness: 3,
      socialnessScore: 3,
      partyHosting: 1,
      sleepTime: 'normal',
      hasPets: false,
      smoking: 'no-smoking',
      roommateRelationship: 'friendly-independent',
    },
    housingNeeds: {
      budget: { min: 800, max: 1200 },
      locations: {
        neighborhoods: ['Downtown', 'Midtown'],
      },
      roomRequirements: {
        roomType: 'private',
        bathroomType: 'nice-to-have-private',
        furnished: 'prefer-furnished',
      },
    },
    preferences: {
      dealbreakers: ['smoking-indoors', 'loud-parties'],
      topPriorities: ['compatibility', 'location'],
    },
    age: 25,
    occupation: 'Software Engineer',
    bio: 'Looking for a clean, quiet place to work from home.',
  }),
})
```

### Getting Matches

```typescript
const response = await fetch('/api/v1/matching/matches')
const matches = await response.json()

// Matches are sorted by compatibility score (highest first)
matches.forEach(match => {
  console.log(`Score: ${match.overallScore}`)
  console.log(`Tier: ${match.compatibility.tier}`)
  console.log(`Reasons: ${match.compatibility.matchReasons.join(', ')}`)
})
```

### Liking a Listing

```typescript
await fetch('/api/v1/matching/matches', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    listingId: 'listing-id-here',
    action: 'like', // or 'pass'
  }),
})
```

## Algorithm Details

### Compatibility Calculation

1. **Dealbreakers Check** (Binary)
   - If any dealbreaker fails, score = 0
   - If passes, continue to scoring

2. **Lifestyle Score** (0-35 points)
   - Cleanliness: 25% weight
   - Noise Level: 20% weight
   - Guest Openness: 15% weight
   - Socialness: 15% weight
   - Party Hosting: 10% weight
   - Sleep Schedule: 15% weight

3. **Housing Fit** (0-15 points)
   - Budget Fit: 40% (6 points)
   - Location: 30% (4.5 points)
   - Room Requirements: 30% (4.5 points)

4. **Social Compatibility** (0-10 points)
   - Relationship Alignment: 50% (5 points)
   - Hangout Frequency: 30% (3 points)
   - Shared Meals: 20% (2 points)

5. **Final Score**
   - Base: 40 points (for passing dealbreakers)
   - + Lifestyle Score (0-35)
   - + Housing Fit (0-15)
   - + Social Score (0-10)
   - = Total (0-100)

## Future Enhancements

1. **Vector Search**: Use pgvector for fast similarity search (requires PostgreSQL extension)
2. **Machine Learning**: Train ML model on successful matches to improve scoring
3. **Real-time Matching**: Push notifications for new high-compatibility matches
4. **Video Tours**: Integrate video tour scheduling
5. **Background Checks**: Optional background check integration
6. **Roommate Agreement**: Digital roommate agreement template

## Testing

To test the compatibility algorithm:

```typescript
import { calculateCompatibility } from '@/lib/matching/compatibility'

const result = calculateCompatibility(userProfile, listing)
console.log('Compatibility Score:', result.overallScore)
console.log('Tier:', result.tier)
console.log('Match Reasons:', result.matchReasons)
console.log('Friction Points:', result.potentialFriction)
```

## Notes

- All lifestyle vectors and preferences are stored as JSON for flexibility
- The compatibility vector is pre-calculated for fast similarity search
- Matches are created on-demand when a user views/interacts with a listing
- The algorithm is deterministic - same inputs always produce same score

