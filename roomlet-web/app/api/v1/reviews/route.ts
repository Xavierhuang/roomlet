import { NextRequest, NextResponse } from 'next/server'
import { requireAuth, getCurrentUser } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { validateBody, validateSearchParams } from '@/lib/validation'
import { ReviewCreateSchema, ReviewQuerySchema } from '@/lib/validation-schemas'
import { sanitizeText } from '@/lib/sanitize'
import { handleApiError, Errors } from '@/lib/errors'
import { updateUserRating } from '@/lib/rating-calculator'
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    
    // Rate limiting for review creation
    const rateLimitResponse = await rateLimit(req, rateLimitConfigs.review, user.id)
    if (rateLimitResponse) {
      return rateLimitResponse
    }
    
    // Validate request body
    const validation = await validateBody(req, ReviewCreateSchema)
    if (!validation.success) {
      return validation.response
    }
    
    const { targetUserId, roomId, rating, comment, serviceName } = validation.data

    // Verify the room exists and user was involved (if roomId provided)
    let room = null
    if (roomId) {
      room = await prisma.roomListing.findUnique({
        where: { id: roomId },
        include: {
          owner: true,
          renter: true,
        },
      })

      if (!room) {
        throw Errors.notFound('Room')
      }

      // Verify user is involved in this room (owner or renter)
      if (room.ownerId !== user.id && room.renterId !== user.id) {
        throw Errors.forbidden('You can only review rooms you are involved in')
      }
    }
    // Verify target user was the other party in the room (if roomId provided)
    if (room && targetUserId !== room.ownerId && targetUserId !== room.renterId) {
      return NextResponse.json(
        { error: 'Target user must be the other party in this room' },
        { status: 400 }
      )
    }

    // Prevent self-review
    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: 'You cannot review yourself' },
        { status: 400 }
      )
    }

    // Check if review already exists
    const existingReview = await prisma.review.findFirst({
      where: {
        reviewerId: user.id,
        targetUserId,
        roomId: roomId || undefined,
      },
    })

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this user for this room' },
        { status: 400 }
      )
    }

    // Create review and update rating atomically in a transaction
    const review = await prisma.$transaction(async (tx) => {
      // Create the review
      const newReview = await tx.review.create({
        data: {
          reviewerId: user.id,
          targetUserId,
          roomId: roomId || null,
          rating,
          comment: comment ? sanitizeText(comment) : null,
        },
        include: {
          reviewer: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
        },
      })

      // Use database aggregation for atomic rating calculation
      // This prevents race conditions when multiple reviews are created simultaneously
      const ratingData = await tx.review.aggregate({
        where: {
          targetUserId,
        },
        _avg: { rating: true },
        _count: { rating: true },
      })

      // Update target user's rating atomically
      await tx.user.update({
        where: { id: targetUserId },
        data: {
          rating: ratingData._avg.rating ? Number(ratingData._avg.rating.toFixed(2)) : 0,
          ratingCount: ratingData._count.rating || 0,
        },
      })

      // Service-specific ratings not implemented - Review model doesn't have serviceName field

      return newReview
    })

    return NextResponse.json(review, { status: 201 })
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to create review')
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser()
    
    if (!user) {
      throw Errors.unauthorized()
    }
    
    const { searchParams } = new URL(req.url)
    
    // Validate query parameters
    const queryValidation = validateSearchParams(searchParams, ReviewQuerySchema)
    if (!queryValidation.success) {
      return NextResponse.json(
        {
          error: 'Invalid query parameters',
          details: queryValidation.errors.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        },
        { status: 400 }
      )
    }
    
    const { targetUserId, roomId, reviewerId, page, limit } = queryValidation.data
    
    const where: any = {
      status: 'APPROVED', // Only show approved reviews to users
    }
    if (targetUserId) where.targetUserId = targetUserId
    if (roomId) where.roomId = roomId
    if (reviewerId) where.reviewerId = reviewerId

    const skip = (page - 1) * limit
    
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          reviewer: {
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
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ])

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error: unknown) {
    return handleApiError(error, 'Failed to fetch reviews')
  }
}
