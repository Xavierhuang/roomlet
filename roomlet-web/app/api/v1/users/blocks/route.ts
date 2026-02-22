import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/v1/users/blocks
 * Get all users blocked by the current user
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const blocks = await prisma.userBlock.findMany({
      where: {
        blockerId: user.id,
      },
      include: {
        blocked: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json({
      blocks: blocks.map(block => ({
        id: block.id,
        blockedUser: block.blocked,
        createdAt: block.createdAt,
      })),
    })
  } catch (error: any) {
    console.error('Error fetching blocked users:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}



