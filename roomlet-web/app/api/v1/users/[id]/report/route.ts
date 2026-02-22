import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { validateBody } from '@/lib/validation'
import { notifyAdmins } from '@/lib/notifications'

const ReportUserSchema = z.object({
  reason: z.enum(['SPAM', 'INAPPROPRIATE', 'HARASSMENT', 'FAKE', 'SCAM', 'OTHER']),
  description: z.string().max(1000).optional().nullable(),
}).strict()

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const reporter = await requireAuth(req)
    const reportedUserId = params.id

    if (reporter.id === reportedUserId) {
      return NextResponse.json(
        { error: 'You cannot report yourself' },
        { status: 400 }
      )
    }

    // Check if reported user exists
    const reportedUser = await prisma.user.findUnique({
      where: { id: reportedUserId },
    })

    if (!reportedUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Validate request body
    const validation = await validateBody(req, ReportUserSchema)
    if (!validation.success) {
      return validation.response
    }

    const { reason, description } = validation.data

    // Check if user already reported this user
    const existingReport = await prisma.userReport.findFirst({
      where: {
        reporterId: reporter.id,
        reportedId: reportedUserId,
        status: 'PENDING',
      },
    })

    if (existingReport) {
      return NextResponse.json(
        { error: 'You have already reported this user' },
        { status: 400 }
      )
    }

    // Create report
    const report = await prisma.userReport.create({
      data: {
        reporterId: reporter.id,
        reportedId: reportedUserId,
        reason,
        description: description || null,
      },
    })

    // Notify admins
    await notifyAdmins(
      'user_reported',
      `User ${reportedUser.name || reportedUser.email} reported by ${reporter.name || reporter.email}. Reason: ${reason}`,
      undefined
    )

    return NextResponse.json(
      {
        message: 'User reported successfully',
        reportId: report.id,
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error reporting user:', error)
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}



