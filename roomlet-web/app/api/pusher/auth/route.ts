import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { pusherServer, getPusherServerInstance } from '@/lib/pusher'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    // Check if Pusher is configured
    const server = getPusherServerInstance()
    if (!server) {
      console.error('Pusher auth: Pusher is not configured')
      return NextResponse.json(
        { error: 'Pusher is not configured' },
        { status: 503 }
      )
    }

    let user
    try {
      user = await requireAuth()
    } catch (authError: any) {
      console.error('Pusher auth: Authentication failed:', authError?.message)
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const contentType = req.headers.get('content-type') || ''
    let socket_id: string | null = null
    let channel_name: string | null = null

    try {
      // Pusher-js sends form-encoded data by default, even if Content-Type header says JSON
      // Try form-encoded first, then JSON as fallback
      if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
        const rawBody = await req.text()
        const params = new URLSearchParams(rawBody)
        socket_id = params.get('socket_id')
        channel_name = params.get('channel_name')
      } else if (contentType.includes('application/json')) {
        try {
          const body = await req.json()
          socket_id = body?.socket_id ?? null
          channel_name = body?.channel_name ?? null
        } catch (jsonError) {
          // If JSON parsing fails, try form-encoded format
          const rawBody = await req.text()
          const params = new URLSearchParams(rawBody)
          socket_id = params.get('socket_id')
          channel_name = params.get('channel_name')
        }
      } else {
        // Default to form-encoded if content-type is unclear
        const rawBody = await req.text()
        const params = new URLSearchParams(rawBody)
        socket_id = params.get('socket_id')
        channel_name = params.get('channel_name')
      }
    } catch (bodyError: any) {
      console.error('Pusher auth: Error reading request body:', bodyError)
      return NextResponse.json(
        { error: 'Invalid request body' },
        { status: 400 }
      )
    }

    if (!socket_id || !channel_name) {
      console.error('Pusher auth: Missing socket_id or channel_name', { socket_id, channel_name })
      return NextResponse.json(
        { error: 'Missing socket_id or channel_name' },
        { status: 400 }
      )
    }

    // Validate channel name format
    // Allow: private-user-{userId}, private-room-{roomId}, presence-room-{roomId}
    const privateUserMatch = channel_name.match(/^private-user-(.+)$/)
    const privateRoomMatch = channel_name.match(/^private-room-(.+)$/)
    const presenceRoomMatch = channel_name.match(/^presence-room-(.+)$/)

    // Authorize private-user-{userId} channels (user can only subscribe to their own)
    if (privateUserMatch) {
      const channelUserId = privateUserMatch[1]
      if (channelUserId !== user.id) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 403 }
        )
      }
    }

    // Authorize private-room-{roomId} and presence-room-{roomId} channels
    // User must be the owner or have an inquiry for the room
    if (privateRoomMatch || presenceRoomMatch) {
      const roomId = privateRoomMatch?.[1] || presenceRoomMatch?.[1]
      
      try {
        // Check if user is the owner or has an inquiry for this room
        const { prisma } = await import('@/lib/prisma')
        const room = await prisma.roomListing.findUnique({
          where: { id: roomId },
          select: {
            ownerId: true,
            inquiries: {
              where: { renterId: user.id },
              select: { id: true },
              take: 1,
            },
          },
        })

        if (!room) {
          console.error('Pusher auth: Room not found', { roomId })
          return NextResponse.json(
            { error: 'Room not found' },
            { status: 404 }
          )
        }

        // Allow if user is owner, has an inquiry, or is admin
        if (
          room.ownerId !== user.id &&
          room.inquiries.length === 0 &&
          user.role !== 'ADMIN'
        ) {
          console.error('Pusher auth: User not authorized for room', { roomId, userId: user.id, ownerId: room.ownerId })
          return NextResponse.json(
            { error: 'Unauthorized' },
            { status: 403 }
          )
        }
      } catch (dbError: any) {
        console.error('Pusher auth: Database error checking room:', dbError)
        return NextResponse.json(
          { error: 'Internal server error' },
          { status: 500 }
        )
      }
    }

    // Authorize the channel
    // For presence channels, include user info
    try {
      if (presenceRoomMatch) {
        const auth = server.authorizeChannel(socket_id, channel_name, {
          user_id: user.id,
          user_info: {
            name: user.name || 'User',
            avatarUrl: user.avatarUrl || '',
          },
        })
        return NextResponse.json(auth)
      } else {
        const auth = server.authorizeChannel(socket_id, channel_name)
        return NextResponse.json(auth)
      }
    } catch (authError: any) {
      console.error('Pusher auth: Error authorizing channel:', {
        error: authError?.message,
        socket_id,
        channel_name,
      })
      return NextResponse.json(
        { error: 'Failed to authorize channel' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Pusher auth error:', {
      message: error?.message,
      stack: error?.stack,
      name: error?.name,
      code: error?.code,
    })
    
    if (error?.message === 'Unauthorized' || error?.message?.includes('Unauthorized')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }
    
    // Don't expose internal error details to client
    return NextResponse.json(
      { error: 'Internal server error', details: process.env.NODE_ENV === 'development' ? error?.message : undefined },
      { status: 500 }
    )
  }
}

