import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * GET /api/v1/rooms/saved
 * Get all saved rooms for the current user
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const savedRooms = await prisma.savedRoom.findMany({
      where: { userId: user.id },
      include: {
        room: {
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
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const rooms = savedRooms.map((sr) => sr.room)

    return NextResponse.json(rooms)
  } catch (error: any) {
    console.error('Error fetching saved rooms:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/rooms/saved
 * Save (bookmark) a room
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { roomId } = body

    if (!roomId) {
      return NextResponse.json({ error: 'roomId is required' }, { status: 400 })
    }

    // Check if room exists
    const room = await prisma.roomListing.findUnique({
      where: { id: roomId },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    // Check if already saved
    const existing = await prisma.savedRoom.findUnique({
      where: {
        userId_roomId: {
          userId: user.id,
          roomId: roomId,
        },
      },
    })

    if (existing) {
      return NextResponse.json({ message: 'Room already saved', saved: true })
    }

    // Save the room
    const savedRoom = await prisma.savedRoom.create({
      data: {
        userId: user.id,
        roomId: roomId,
      },
      include: {
        room: {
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
          },
        },
      },
    })

    return NextResponse.json({ message: 'Room saved', saved: true, room: savedRoom.room }, { status: 201 })
  } catch (error: any) {
    console.error('Error saving room:', error)
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Room already saved' }, { status: 400 })
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/v1/rooms/saved
 * Unsave (remove bookmark) a room
 */
export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const roomId = searchParams.get('roomId')

    if (!roomId) {
      return NextResponse.json({ error: 'roomId is required' }, { status: 400 })
    }

    // Remove the saved room
    await prisma.savedRoom.deleteMany({
      where: {
        userId: user.id,
        roomId: roomId,
      },
    })

    return NextResponse.json({ message: 'Room unsaved', saved: false })
  } catch (error: any) {
    console.error('Error unsaving room:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

