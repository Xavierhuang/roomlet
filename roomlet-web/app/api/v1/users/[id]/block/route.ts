import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const blocker = await requireAuth(req)
    const blockedUserId = params.id

    if (blocker.id === blockedUserId) {
      return NextResponse.json(
        { error: 'You cannot block yourself' },
        { status: 400 }
      )
    }

    // Check if user to block exists
    const userToBlock = await prisma.user.findUnique({
      where: { id: blockedUserId },
    })

    if (!userToBlock) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if already blocked
    const existingBlock = await prisma.userBlock.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId: blocker.id,
          blockedId: blockedUserId,
        },
      },
    })

    if (existingBlock) {
      return NextResponse.json(
        { message: 'User is already blocked' },
        { status: 200 }
      )
    }

    // Create block
    await prisma.userBlock.create({
      data: {
        blockerId: blocker.id,
        blockedId: blockedUserId,
      },
    })

    return NextResponse.json(
      { message: 'User blocked successfully' },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error blocking user:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const blocker = await requireAuth(req)
    const blockedUserId = params.id

    // Remove block
    await prisma.userBlock.deleteMany({
      where: {
        blockerId: blocker.id,
        blockedId: blockedUserId,
      },
    })

    return NextResponse.json(
      { message: 'User unblocked successfully' },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('Error unblocking user:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await requireAuth(req)
    const otherUserId = params.id

    // Check if user has blocked the other user
    const block = await prisma.userBlock.findUnique({
      where: {
        blockerId_blockedId: {
          blockerId: user.id,
          blockedId: otherUserId,
        },
      },
    })

    return NextResponse.json({
      isBlocked: !!block,
    })
  } catch (error: any) {
    console.error('Error checking block status:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}



