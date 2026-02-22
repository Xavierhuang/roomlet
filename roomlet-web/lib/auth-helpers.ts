import { getServerSession } from 'next-auth'
import { authOptions } from './auth'
import { prisma } from './prisma'
import { checkSuspension } from './suspension-check'
import jwt from 'jsonwebtoken'
import { NextRequest } from 'next/server'

export async function getCurrentUser(req?: NextRequest) {
  console.log(`[getCurrentUser] Called with req: ${!!req}`)
  // First, try JWT token from Authorization header (for mobile apps)
  if (req) {
    const authHeader = req.headers.get('authorization') || req.headers.get('Authorization')
    console.log(`[getCurrentUser] Request has auth header: ${!!authHeader}`)
    console.log(`[getCurrentUser] Auth header value (first 50 chars): ${authHeader?.substring(0, 50)}`)
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      console.log(`[getCurrentUser] Token extracted, length: ${token.length}`)
      try {
        const decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET || 'fallback-secret') as {
          id: string
          email: string
          role: string
        }
        console.log(`[getCurrentUser] JWT decoded successfully, user id: ${decoded.id}`)
        
        const user = await prisma.user.findUnique({
          where: { id: decoded.id },
        })
        
        if (user) {
          console.log(`[getCurrentUser] User found: ${user.email}`)
          return user
        } else {
          console.log(`[getCurrentUser] User not found in database for id: ${decoded.id}`)
        }
      } catch (error: any) {
        // JWT verification failed - if Bearer token was provided, it's invalid
        console.error(`[getCurrentUser] JWT verification failed: ${error.message}`)
        console.error(`[getCurrentUser] JWT error stack: ${error.stack}`)
        console.error(`[getCurrentUser] Token length: ${token.length}`)
        console.error(`[getCurrentUser] NEXTAUTH_SECRET present: ${!!process.env.NEXTAUTH_SECRET}`)
        // If Bearer token was provided, throw error (don't fall through to NextAuth)
        // This ensures mobile clients get proper error messages
        throw new Error('Unauthorized')
      }
    } else {
      console.log(`[getCurrentUser] Auth header does not start with Bearer: ${authHeader?.substring(0, 20)}`)
    }
  } else {
    console.log(`[getCurrentUser] No request object provided`)
  }
  
  // Fall back to NextAuth session (for web)
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) {
    return null
  }

  return await prisma.user.findUnique({
    where: { email: session.user.email },
  })
}

export async function requireAuth(req?: NextRequest) {
  try {
    console.log(`[requireAuth] Called with req: ${!!req}`)
    const user = await getCurrentUser(req)
    if (!user) {
      console.error(`[requireAuth] getCurrentUser returned null`)
      throw new Error('Unauthorized')
    }
    console.log(`[requireAuth] User authenticated: ${user.id}`)
    
    // Check if user account is suspended
    await checkSuspension(user.id)
    
    return user
  } catch (error: any) {
    console.error(`[requireAuth] Error: ${error.message}`)
    console.error(`[requireAuth] Error stack: ${error.stack}`)
    throw error
  }
}

export async function requireRole(role: 'CLIENT' | 'WORKER' | 'ADMIN', req?: NextRequest) {
  const user = await requireAuth(req)
  if (user.role !== role && user.role !== 'ADMIN') {
    throw new Error('Forbidden')
  }
  return user
}

