import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const currentUser = await requireAuth(req)

    // Check if profile is complete enough for verification
    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
      include: {
        skills: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Role-specific verification requirements
    if (user.role === 'OWNER') {
      // Basic requirements check for owners
      if (!user.skills || user.skills.length === 0) {
        return NextResponse.json(
          { error: 'Please add at least one skill before submitting for verification' },
          { status: 400 }
        )
      }

      if (!user.bio || user.bio.trim().length < 20) {
        return NextResponse.json(
          { error: 'Please add a bio (at least 20 characters) before submitting for verification' },
          { status: 400 }
        )
      }


      // Require service type

      // If service type is IN_PERSON or BOTH, require location
    } else if (user.role === 'RENTER') {
      // Basic requirements for renters
      if (!user.name || user.name.trim().length === 0) {
        return NextResponse.json(
          { error: 'Please complete your profile name before submitting for verification' },
          { status: 400 }
        )
      }
    }

    // Require ID document upload for all users
    if (!user.idDocumentUrl || !user.idDocumentType) {
      return NextResponse.json(
        { error: 'Please upload your ID document before submitting for verification' },
        { status: 400 }
      )
    }

    // Set status to PENDING - requires admin approval
    const verificationStatus = 'PENDING'

    await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationStatus,
      },
    })

    // TODO: Send notification to admin about new verification request
    // Admins will review and approve/reject via admin panel

    return NextResponse.json({
      message: 'Verification submitted! An admin will review your profile within 24-48 hours.',
      status: verificationStatus,
    })
  } catch (error: any) {
    console.error('Error submitting verification:', error)
    if (error.message === 'Unauthorized' || error.message === 'Forbidden') {
      return NextResponse.json(
        { error: error.message },
        { status: error.message === 'Unauthorized' ? 401 : 403 }
      )
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

