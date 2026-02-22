import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * GET /api/v1/users/views
 * Get users who viewed the current user's profile
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '50')

    // Get profile views for this user
    const views = await prisma.profileView.findMany({
      where: { viewedUserId: user.id },
      include: {
        viewer: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            bio: true,
            rating: true,
            ratingCount: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      distinct: ['viewerId'], // Only get unique viewers (most recent view per viewer)
    })

    // Group by viewer and get the most recent view time
    const viewerMap = new Map()
    for (const view of views) {
      const viewerId = view.viewerId
      if (!viewerMap.has(viewerId) || viewerMap.get(viewerId).createdAt < view.createdAt) {
        viewerMap.set(viewerId, {
          user: view.viewer,
          viewedAt: view.createdAt,
        })
      }
    }

    const viewers = Array.from(viewerMap.values()).map((item) => ({
      id: item.user.id,
      user: item.user,
      viewedAt: item.viewedAt,
    }))

    return NextResponse.json(viewers)
  } catch (error: any) {
    console.error('Error fetching profile views:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/users/views
 * Record a profile view (called when user views someone's profile)
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { viewedUserId } = body

    if (!viewedUserId) {
      return NextResponse.json({ error: 'viewedUserId is required' }, { status: 400 })
    }

    // Don't record self-views
    if (viewedUserId === user.id) {
      return NextResponse.json({ message: 'Self-view not recorded' })
    }

    // Check if user exists
    const viewedUser = await prisma.user.findUnique({
      where: { id: viewedUserId },
    })

    if (!viewedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Record the view (or update if exists within last minute to prevent spam)
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000)
    
    const existingView = await prisma.profileView.findFirst({
      where: {
        viewedUserId: viewedUserId,
        viewerId: user.id,
        createdAt: {
          gte: oneMinuteAgo,
        },
      },
    })

    if (existingView) {
      return NextResponse.json({ message: 'View already recorded recently' })
    }

    // Create new view
    await prisma.profileView.create({
      data: {
        viewedUserId: viewedUserId,
        viewerId: user.id,
      },
    })

    return NextResponse.json({ message: 'Profile view recorded' }, { status: 201 })
  } catch (error: any) {
    console.error('Error recording profile view:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ message: 'View already recorded' })
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

