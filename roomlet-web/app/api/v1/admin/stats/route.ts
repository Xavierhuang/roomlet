import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth()

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get statistics
    const [
      totalUsers,
      renterCount,
      ownerCount,
      verifiedOwners,
      totalRooms,
      availableRooms,
      rentedRooms,
      totalInquiries,
      pendingInquiries,
      newUsersToday,
      activeInquiries,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'RENTER' } }),
      prisma.user.count({ where: { role: 'OWNER' } }),
      prisma.user.count({ where: { role: 'OWNER', verificationStatus: 'VERIFIED' } }),
      prisma.roomListing.count(),
      prisma.roomListing.count({ where: { status: 'AVAILABLE' } }),
      prisma.roomListing.count({ where: { status: 'RENTED' } }),
      prisma.inquiry.count(),
      prisma.inquiry.count({ where: { status: 'PENDING' } }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      prisma.inquiry.count({
        where: {
          status: {
            in: ['PENDING', 'ACCEPTED'],
          },
        },
      }),
    ])

    return NextResponse.json({
      totalUsers,
      renterCount,
      ownerCount,
      verifiedOwners,
      totalRooms,
      availableRooms,
      rentedRooms,
      totalInquiries,
      pendingInquiries,
      activeInquiries,
      newUsersToday,
    })
  } catch (error: any) {
    console.error('Error fetching stats:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
