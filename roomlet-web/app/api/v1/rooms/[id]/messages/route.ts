import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { triggerMessageEvent } from '@/lib/pusher'
import { sanitizeText } from '@/lib/sanitize'
import { createNotification } from '@/lib/notifications'
import { containsContactInfo, getContactInfoErrorMessage } from '@/lib/contact-filter'

// Force dynamic rendering to ensure headers are available
export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req)

    const room = await prisma.roomListing.findUnique({
      where: { id: params.id },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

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

    const messages = await prisma.message.findMany({
      where: {
        roomId: params.id,
        ...(allBlockedIds.length > 0 && {
          AND: [
            { senderId: { notIn: allBlockedIds } },
            { receiverId: { notIn: allBlockedIds } },
          ],
        }),
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        attachments: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    })

    return NextResponse.json(messages)
  } catch (error: any) {
    console.error('Error fetching messages:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const { content, attachmentIds } = body

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message content is required' },
        { status: 400 }
      )
    }

    if (containsContactInfo(content)) {
      return NextResponse.json(
        { error: getContactInfoErrorMessage(content) },
        { status: 400 }
      )
    }

    const room = await prisma.roomListing.findUnique({
      where: { id: params.id },
      include: {
        owner: true,
        renter: true,
      },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    // Check if user is blocked by the other party or has blocked them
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

    // Determine receiver
    let receiverId: string | undefined
    
    if (room.ownerId && user.id !== room.ownerId) {
      // User is not the owner - message goes to the owner
      receiverId = room.ownerId
    } else if (room.ownerId && room.renterId && user.id === room.ownerId) {
      // User is the owner and there's a renter - message goes to the renter
      receiverId = room.renterId
    } else if (room.ownerId && user.id === room.ownerId) {
      // User is the owner, no renter assigned - find the last person who messaged
      const lastMessage = await prisma.message.findFirst({
        where: {
          roomId: params.id,
          senderId: { not: user.id },
        },
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          senderId: true,
        },
      })
      receiverId = lastMessage?.senderId
    }

    // Prevent sending messages to blocked users
    if (receiverId && allBlockedIds.includes(receiverId)) {
      return NextResponse.json(
        { error: 'Cannot send message to this user' },
        { status: 403 }
      )
    }

    const message = await prisma.message.create({
      data: {
        roomId: params.id,
        senderId: user.id,
        receiverId: receiverId,
        content: sanitizeText(content.trim()),
        attachments: attachmentIds
          ? {
              connect: attachmentIds.map((id: string) => ({ id })),
            }
          : undefined,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        attachments: true,
      },
    })

    // Trigger Pusher event for real-time updates
    try {
      await triggerMessageEvent(`room-${params.id}`, message)
    } catch (error) {
      console.error('Failed to trigger Pusher event:', error)
    }

    // Create notification for receiver if message was sent
    if (receiverId) {
      try {
        await createNotification(
          receiverId,
          'message_received',
          `New message from ${message.sender.name || 'User'}`,
          params.id
        )
      } catch (error) {
        console.error('Failed to create message notification:', error)
      }
    }

    return NextResponse.json(message, { status: 201 })
  } catch (error: any) {
    console.error('Error creating message:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

