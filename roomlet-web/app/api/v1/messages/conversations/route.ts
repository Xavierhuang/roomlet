import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { triggerMessageEvent } from '@/lib/pusher'
import { sanitizeText } from '@/lib/sanitize'
import { createNotification } from '@/lib/notifications'

/**
 * GET /api/v1/messages/conversations
 * Get all conversations for the current user
 * Returns rooms where user has sent or received messages
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Get list of blocked users (users blocked by current user or who blocked current user)
    const blockedByUser = await prisma.userBlock.findMany({
      where: { blockerId: user.id },
      select: { blockedId: true },
    })
    const blockedUserIds = blockedByUser.map(b => b.blockedId)
    
    const blockedByOthers = await prisma.userBlock.findMany({
      where: { blockedId: user.id },
      select: { blockerId: true },
    })
    const blockerIds = blockedByOthers.map(b => b.blockerId)
    
    const allBlockedIds = [...blockedUserIds, ...blockerIds]

    // Find all messages where user has sent or received messages
    // Exclude messages from/to blocked users
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: user.id },
          { receiverId: user.id },
        ],
        ...(allBlockedIds.length > 0 && {
          AND: [
            { senderId: { notIn: allBlockedIds } },
            { receiverId: { notIn: allBlockedIds } },
          ],
        }),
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
            renter: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
            inquiries: {
              select: {
                id: true,
                status: true,
                createdAt: true,
              },
            },
            _count: {
              select: {
                inquiries: true,
                messages: true,
              },
            },
          },
        },
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Group messages by room and get the latest message for each
    const roomMap = new Map<string, any>()
    
    for (const message of messages) {
      const roomId = message.roomId
      if (!roomId) continue // Skip messages without a room
      
      if (!roomMap.has(roomId)) {
        // Determine the other participant
        const otherUser = message.senderId === user.id 
          ? message.receiver 
          : message.sender
        
        // Count unread messages (messages sent to current user that haven't been read)
        const unreadCount = await prisma.message.count({
          where: {
            roomId: roomId,
            receiverId: user.id,
            readAt: null,
          },
        })
        
        roomMap.set(roomId, {
          roomId,
          room: message.room,
          otherUser,
          lastMessage: {
            id: message.id,
            content: message.content,
            senderId: message.senderId,
            receiverId: message.receiverId,
            roomId: message.roomId,
            isRead: message.readAt !== null,
            createdAt: message.createdAt.toISOString(),
            sender: message.sender,
          },
          unreadCount,
        })
      } else {
        const existing = roomMap.get(roomId)!
        // Update if this message is newer
        if (message.createdAt > new Date(existing.lastMessage.createdAt)) {
          existing.lastMessage = {
            id: message.id,
            content: message.content,
            senderId: message.senderId,
            receiverId: message.receiverId,
            roomId: message.roomId,
            isRead: message.readAt !== null,
            createdAt: message.createdAt.toISOString(),
            sender: message.sender,
          }
        }
      }
    }

    const conversations = Array.from(roomMap.values())

    return NextResponse.json({ conversations })
  } catch (error: any) {
    console.error('Error fetching conversations:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/messages/conversations
 * Start a new conversation about a room (requires roomId)
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const { receiverId, content, roomId } = body

    if (!receiverId) {
      return NextResponse.json(
        { error: 'Receiver ID is required' },
        { status: 400 }
      )
    }

    if (!roomId) {
      return NextResponse.json(
        { error: 'Room ID is required' },
        { status: 400 }
      )
    }

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message content is required' },
        { status: 400 }
      )
    }

    // Check if receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
    })

    if (!receiver) {
      return NextResponse.json(
        { error: 'Receiver not found' },
        { status: 404 }
      )
    }

    // Check if room exists
    const room = await prisma.roomListing.findUnique({
      where: { id: roomId },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    })

    if (!room) {
      return NextResponse.json(
        { error: 'Room not found' },
        { status: 404 }
      )
    }

    // Create the message
    const message = await prisma.message.create({
      data: {
        roomId: room.id,
        senderId: user.id,
        receiverId: receiverId,
        content: sanitizeText(content.trim()),
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        room: {
          include: {
            owner: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
        },
      },
    })

    // Trigger Pusher event
    try {
      await triggerMessageEvent(room.id, message)
    } catch (error) {
      console.error('Failed to trigger Pusher event:', error)
    }

    // Create notification
    try {
      await createNotification(
        receiverId,
        'message_received',
        `New message from ${message.sender.name || 'User'}`,
        room.id
      )
    } catch (error) {
      console.error('Failed to create notification:', error)
    }

    return NextResponse.json({ message, room }, { status: 201 })
  } catch (error: any) {
    console.error('Error starting conversation:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

