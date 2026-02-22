import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth()

    // Get all rooms for this owner
    const rooms = await prisma.roomListing.findMany({
      where: {
        ownerId: user.id,
      },
      include: {
        inquiries: {
          include: {
            renter: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Calculate stats
    const totalRooms = rooms.length
    const availableRooms = rooms.filter(r => r.status === 'AVAILABLE').length
    const rentedRooms = rooms.filter(r => r.status === 'RENTED').length
    const bookedRooms = rooms.filter(r => r.status === 'BOOKED').length

    // Get all inquiries across all rooms
    const allInquiries = rooms.flatMap(r => r.inquiries)
    const totalInquiries = allInquiries.length
    const pendingInquiries = allInquiries.filter(i => i.status === 'PENDING').length
    const acceptedInquiries = allInquiries.filter(i => i.status === 'ACCEPTED').length

    // Get recent inquiries (last 5)
    const recentInquiries = allInquiries
      .slice(0, 5)
      .map(i => ({
        id: i.id,
        roomId: i.roomId,
        roomTitle: rooms.find(r => r.id === i.roomId)?.title || 'Unknown',
        renter: i.renter,
        status: i.status,
        createdAt: i.createdAt,
      }))

    // Calculate average rating from reviews
    const reviews = await prisma.review.findMany({
      where: {
        targetUserId: user.id,
      },
    })

    const averageRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0

    // Get rooms by status for this month
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const thisMonthRooms = rooms.filter(r => r.createdAt >= startOfMonth)
    const thisMonthInquiries = allInquiries.filter(i => i.createdAt >= startOfMonth).length

    return NextResponse.json({
      stats: {
        totalRooms,
        availableRooms,
        rentedRooms,
        bookedRooms,
        totalInquiries,
        pendingInquiries,
        acceptedInquiries,
        averageRating,
        ratingCount: reviews.length,
        thisMonthRooms: thisMonthRooms.length,
        thisMonthInquiries,
      },
      recentInquiries,
    })
  } catch (error: any) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}
