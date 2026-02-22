import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

/**
 * PATCH /api/v1/messages/[id]/read
 * Mark a message as read
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req)

    // Find the message and verify it's for the current user
    const message = await prisma.message.findUnique({
      where: { id: params.id },
    })

    if (!message) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    // Only the receiver can mark a message as read
    if (message.receiverId !== user.id) {
      return NextResponse.json(
        { error: 'You can only mark messages sent to you as read' },
        { status: 403 }
      )
    }

    // Update the message to mark it as read
    const updatedMessage = await prisma.message.update({
      where: { id: params.id },
      data: {
        readAt: new Date(),
      },
    })

    return NextResponse.json(updatedMessage)
  } catch (error: any) {
    console.error('Error marking message as read:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

