import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    await requireRole('ADMIN')

    const { searchParams } = new URL(req.url)
    const period = searchParams.get('period') || '30' // days
    const days = parseInt(period)

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    startDate.setHours(0, 0, 0, 0)

    // Get all room listings
    const roomListings = await prisma.roomListing.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Get all inquiries
    const inquiries = await prisma.inquiry.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      include: {
        renter: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        room: {
          select: {
            id: true,
            title: true,
            price: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Calculate statistics
    const stats = {
      totalRooms: roomListings.length,
      totalInquiries: inquiries.length,
      roomsByStatus: {} as Record<string, number>,
      inquiriesByStatus: {} as Record<string, number>,
      byDay: [] as Array<{ date: string; rooms: number; inquiries: number }>,
    }

    // Process room listings
    roomListings.forEach((room) => {
      if (!stats.roomsByStatus[room.status]) {
        stats.roomsByStatus[room.status] = 0
      }
      stats.roomsByStatus[room.status]++

      // Group by day
      const dateKey = new Date(room.createdAt).toISOString().split('T')[0]
      const dayEntry = stats.byDay.find((d) => d.date === dateKey)
      if (dayEntry) {
        dayEntry.rooms++
      } else {
        stats.byDay.push({
          date: dateKey,
          rooms: 1,
          inquiries: 0,
        })
      }
    })

    // Process inquiries
    inquiries.forEach((inquiry) => {
      if (!stats.inquiriesByStatus[inquiry.status]) {
        stats.inquiriesByStatus[inquiry.status] = 0
      }
      stats.inquiriesByStatus[inquiry.status]++

      // Group by day
      const dateKey = new Date(inquiry.createdAt).toISOString().split('T')[0]
      const dayEntry = stats.byDay.find((d) => d.date === dateKey)
      if (dayEntry) {
        dayEntry.inquiries++
      } else {
        stats.byDay.push({
          date: dateKey,
          rooms: 0,
          inquiries: 1,
        })
      }
    })

    // Sort by date
    stats.byDay.sort((a, b) => a.date.localeCompare(b.date))

    return NextResponse.json({
      period: {
        days,
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString(),
      },
      stats,
      summary: {
        totalRooms: roomListings.length,
        totalInquiries: inquiries.length,
        averageInquiriesPerRoom: roomListings.length > 0 ? inquiries.length / roomListings.length : 0,
      },
      roomListings: roomListings.slice(0, 100), // Limit to recent 100
      inquiries: inquiries.slice(0, 100), // Limit to recent 100
    })
  } catch (error: any) {
    console.error('Error fetching revenue data:', error)
    if (error.message === 'Unauthorized' || error.message === 'Forbidden') {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
