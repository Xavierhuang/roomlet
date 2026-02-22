import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { generateCompatibilityVector } from '@/lib/matching/compatibility'

/**
 * GET /api/v1/matching/profile
 * Get user's matching profile
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await prisma.userProfile.findUnique({
      where: { userId: user.id },
    })

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    return NextResponse.json(profile)
  } catch (error: any) {
    console.error('Error fetching profile:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/matching/profile
 * Create or update user's matching profile
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const {
      lifestyleVector,
      housingNeeds,
      preferences,
      age,
      occupation,
      bio,
      photo,
      onboardingStep,
      onboardingCompleted,
    } = body

    // Generate compatibility vector
    const compatibilityVector = generateCompatibilityVector({
      lifestyleVector,
      housingNeeds,
      preferences,
    } as any)

    // Create or update profile
    const profile = await prisma.userProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        lifestyleVector: lifestyleVector as any,
        housingNeeds: housingNeeds as any,
        preferences: preferences as any,
        compatibilityVector: compatibilityVector as any,
        age: age || null,
        occupation: occupation || null,
        bio: bio || null,
        photo: photo || null,
        onboardingStep: onboardingStep || 0,
        onboardingCompleted: onboardingCompleted || false,
        metrics: {
          views: 0,
          likes: 0,
          messages: 0,
          scheduled: 0,
        },
      },
      update: {
        lifestyleVector: lifestyleVector ? (lifestyleVector as any) : undefined,
        housingNeeds: housingNeeds ? (housingNeeds as any) : undefined,
        preferences: preferences ? (preferences as any) : undefined,
        compatibilityVector: compatibilityVector as any,
        age: age !== undefined ? age : undefined,
        occupation: occupation !== undefined ? occupation : undefined,
        bio: bio !== undefined ? bio : undefined,
        photo: photo !== undefined ? photo : undefined,
        onboardingStep: onboardingStep !== undefined ? onboardingStep : undefined,
        onboardingCompleted: onboardingCompleted !== undefined ? onboardingCompleted : undefined,
      },
    })

    return NextResponse.json(profile)
  } catch (error: any) {
    console.error('Error updating profile:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error?.message },
      { status: 500 }
    )
  }
}

