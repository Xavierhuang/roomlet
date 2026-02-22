import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { getRoomRecommendations, RoomPreferences } from '@/lib/ai/recommendations'

/**
 * POST /api/v1/ai/recommendations
 * Get AI-powered room recommendations based on user preferences
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req).catch(() => null)
    const body = await req.json()
    const preferences: RoomPreferences = body.preferences || {}

    // Get available rooms
    const where: any = {
      status: 'AVAILABLE',
    }

    // Apply basic filters if provided
    if (preferences.maxPrice) {
      where.price = { ...where.price, lte: preferences.maxPrice }
    }
    if (preferences.minPrice) {
      where.price = { ...where.price, gte: preferences.minPrice }
    }
    if (preferences.bedrooms) {
      where.bedrooms = preferences.bedrooms
    }
    if (preferences.location) {
      where.OR = [
        { city: { contains: preferences.location, mode: 'insensitive' } },
        { state: { contains: preferences.location, mode: 'insensitive' } },
        { address: { contains: preferences.location, mode: 'insensitive' } },
      ]
    }

    const rooms = await prisma.roomListing.findMany({
      where,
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
        _count: {
          select: {
            messages: true,
            inquiries: true,
          },
        },
      },
      take: 50, // Limit for performance
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Get AI recommendations
    const recommendations = await getRoomRecommendations(preferences, rooms)

    return NextResponse.json({
      recommendations: recommendations.map((r) => ({
        room: r.room,
        matchScore: r.score,
        matchReasons: r.reasons,
      })),
      total: recommendations.length,
    })
  } catch (error: any) {
    console.error('Error getting AI recommendations:', error)
    return NextResponse.json(
      {
        error: 'Failed to get recommendations',
        details:
          process.env.NODE_ENV === 'development' ? error?.message : undefined,
      },
      { status: 500 }
    )
  }
}

