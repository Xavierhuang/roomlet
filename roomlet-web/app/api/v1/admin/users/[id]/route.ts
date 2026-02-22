import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { handleApiError } from '@/lib/errors'

export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireRole('ADMIN')
    
    const userId = params.id

    // Fetch comprehensive user data
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        skills: true,
        _count: {
          select: {
            roomsPosted: true,
            inquiries: true,
            reviewsReceived: true,
            reviewsGiven: true,
            notifications: true,
          },
        },
        roomsPosted: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            _count: {
              select: {
                inquiries: true,
                messages: true,
              },
            },
          },
        },
        inquiries: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            room: {
              select: {
                id: true,
                title: true,
                price: true,
                owner: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
        reviewsReceived: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            reviewer: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        reviewsGiven: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            targetUser: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Calculate additional stats
    const averageRating = user.reviewsReceived?.length > 0
      ? user.reviewsReceived.reduce((sum, r) => sum + r.rating, 0) / user.reviewsReceived.length
      : 0

    return NextResponse.json({
      user: {
        ...user,
        averageRating,
      },
    })
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch user details')
  }
}
