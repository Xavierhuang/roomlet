import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { calculateCompatibility, generateCompatibilityVector } from '@/lib/matching/compatibility'

/**
 * GET /api/v1/matching/matches
 * Get matches for the current user
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user profile
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
    })

    if (!userProfile) {
      return NextResponse.json({ error: 'Profile not found. Please complete onboarding.' }, { status: 404 })
    }

    // Get existing matches
    const matches = await prisma.match.findMany({
      where: { userId: user.id },
      include: {
        listing: {
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                rating: true,
                ratingCount: true,
              },
            },
            currentRoommates: true,
          },
        },
      },
      orderBy: { overallScore: 'desc' },
      take: 50,
    })

    return NextResponse.json(matches)
  } catch (error: any) {
    console.error('Error fetching matches:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/matching/matches
 * Create or update a match (like/pass)
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { listingId, action } = body // 'like' or 'pass'

    if (!listingId || !action) {
      return NextResponse.json({ error: 'Missing listingId or action' }, { status: 400 })
    }

    // Get user profile
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
    })

    if (!userProfile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    // Get listing
    const listing = await prisma.roomListing.findUnique({
      where: { id: listingId },
      include: {
        currentRoommates: true,
      },
    })

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 })
    }

    // Calculate compatibility
    const compatibility = calculateCompatibility(
      userProfile as any,
      {
        roomDetails: {
          rent: listing.price,
          estimatedUtilities: listing.utilitiesIncluded ? 0 : 100, // Estimate
          neighborhood: listing.city || '',
          roomType: listing.bedrooms === 1 ? 'private' : 'shared',
          bathroomType: listing.bathrooms >= 1 ? 'private' : 'shared',
          furnished: listing.furnished,
        },
        currentRoommates: listing.currentRoommates.map((rm) => ({
          lifestyleVector: rm.lifestyleVector as any,
        })),
        idealRoommate: (listing.idealRoommate as any) || {
          ageRange: [18, 99],
          genderPreference: [],
          mustHaves: [],
          dealbreakers: [],
          preferredLifestyle: {},
        },
      }
    )

    // Create or update match
    const match = await prisma.match.upsert({
      where: {
        userId_listingId: {
          userId: user.id,
          listingId,
        },
      },
      create: {
        userId: user.id,
        listingId,
        overallScore: compatibility.overallScore,
        compatibility: compatibility as any,
        status: action === 'like' ? 'LIKED' : 'PASSED',
        interactions: {
          userLiked: action === 'like',
          userPassed: action === 'pass',
          listerLiked: false,
          listerPassed: false,
          messagesSent: 0,
        } as any,
      },
      update: {
        status: action === 'like' ? 'LIKED' : 'PASSED',
        interactions: {
          userLiked: action === 'like',
          userPassed: action === 'pass',
          listerLiked: false,
          listerPassed: false,
          messagesSent: 0,
        } as any,
      },
    })

    return NextResponse.json(match)
  } catch (error: any) {
    console.error('Error creating match:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

