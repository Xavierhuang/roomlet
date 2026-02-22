import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limit'
import { validateBody } from '@/lib/validation'
import { z } from 'zod'

const MobileSigninSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  // Rate limiting
  const rateLimitResponse = await rateLimit(req, rateLimitConfigs.auth)
  if (rateLimitResponse) {
    return rateLimitResponse
  }

  try {
    // Validate request body
    const validation = await validateBody(req, MobileSigninSchema)
    if (!validation.success) {
      return validation.response
    }

    const { email, password } = validation.data

    // Normalize email - lowercase and trim (emails are case-insensitive)
    const normalizedEmail = email.trim().toLowerCase()

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (!user) {
      console.log(`[Mobile Signin] User not found for email: ${normalizedEmail}`)
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    if (!user.hashedPassword) {
      console.log(`[Mobile Signin] User found but has no password (likely OAuth user): ${normalizedEmail}`)
      return NextResponse.json(
        { error: 'This account was created with a social login. Please sign in using Google or GitHub.' },
        { status: 401 }
      )
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.hashedPassword)
    if (!isValid) {
      console.log(`[Mobile Signin] Invalid password for email: ${normalizedEmail}`)
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    console.log(`[Mobile Signin] Successful signin for email: ${normalizedEmail}, user ID: ${user.id}`)

    // Generate JWT token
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
    })
  } catch (error: any) {
    console.error('Mobile signin error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}



