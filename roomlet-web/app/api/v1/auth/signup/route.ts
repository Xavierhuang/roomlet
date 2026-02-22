import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { generateUniqueSlug, generateSlug } from '@/lib/slug'
import { validateBody } from '@/lib/validation'
import { SignupSchema } from '@/lib/validation-schemas'
import { validatePasswordStrength } from '@/lib/password-policy'
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limit'
import { getPlatformSettings } from '@/lib/settings'

export async function POST(req: NextRequest) {
  // Rate limiting - strict for signup to prevent abuse
  const rateLimitResponse = await rateLimit(req, rateLimitConfigs.auth)
  if (rateLimitResponse) {
    return rateLimitResponse
  }

  try {
    // Check if new registrations are allowed
    const settings = await getPlatformSettings()
    if (!settings.allowNewRegistrations) {
      return NextResponse.json(
        { error: 'New registrations are currently disabled. Please contact support for assistance.' },
        { status: 403 }
      )
    }
    // Validate request body
    const validation = await validateBody(req, SignupSchema)
    if (!validation.success) {
      console.error('Signup validation error:', validation.response)
      return validation.response
    }
    
    const { email, password, name, phone, role } = validation.data
    
    // Normalize email - lowercase and trim (emails are case-insensitive)
    const normalizedEmail = email.trim().toLowerCase()
    
    // Normalize phone - convert empty string to null
    const normalizedPhone = phone && phone.trim() !== '' ? phone.trim() : null
    
    // Normalize name - convert empty string to null
    const normalizedName = name && name.trim() !== '' ? name.trim() : null

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password)
    if (!passwordValidation.valid) {
      return NextResponse.json(
        {
          error: 'Password does not meet security requirements',
          details: passwordValidation.errors,
          strength: passwordValidation.strength,
        },
        { status: 400 }
      )
    }

    // Validate phone number for room owners (must be in E.164 format)
    if (role === 'OWNER' && !normalizedPhone) {
      return NextResponse.json(
        { error: 'Phone number is required for room owners and must be in E.164 format (e.g., +1234567890)' },
        { status: 400 }
      )
    }
    
    // Validate phone format if provided
    if (normalizedPhone && !/^\+[1-9]\d{1,14}$/.test(normalizedPhone)) {
      return NextResponse.json(
        { error: 'Phone number must be in E.164 format (e.g., +1234567890)' },
        { status: 400 }
      )
    }

    // Check if user already exists (using normalized email)
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      return NextResponse.json(
        { 
          error: 'An account with this email already exists. Please sign in instead, or use a different email address.',
          code: 'USER_ALREADY_EXISTS'
        },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Generate slug for owners and renters (for public profiles)
    let slug: string | undefined = undefined
    if (role === 'OWNER' || role === 'RENTER') {
      const baseSlug = name || email.split('@')[0]
      const existingSlugs = await prisma.user.findMany({
        where: { slug: { not: null } },
        select: { slug: true },
      })
      slug = generateUniqueSlug(
        baseSlug,
        existingSlugs.map((u: { slug: string | null }) => u.slug!).filter(Boolean)
      )
    }

    // Create user (using normalized email)
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: normalizedName,
        phone: normalizedPhone,
        slug,
        hashedPassword,
        role: role === 'OWNER' ? 'OWNER' : 'RENTER',
        termsAcceptedAt: new Date(), // Record when user accepted terms
        privacyAcceptedAt: new Date(), // Record when user accepted privacy policy
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        rating: true,
        ratingCount: true,
        createdAt: true,
      },
    })

    // Generate JWT token for automatic login after signup
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.NEXTAUTH_SECRET || 'fallback-secret',
      {
        expiresIn: '30d', // 30 days
      }
    )

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        rating: user.rating,
        totalReviews: user.ratingCount,
      },
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating user:', error)
    return NextResponse.json(
      { 
        error: error.message || 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

