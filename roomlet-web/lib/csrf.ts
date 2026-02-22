import { NextRequest, NextResponse } from 'next/server'

/**
 * CSRF Protection utilities
 */

// In-memory CSRF token store (in production, use Redis)
const csrfTokens = new Map<string, { token: string; expiresAt: number }>()
const CSRF_TOKEN_EXPIRY = 60 * 60 * 1000 // 1 hour

/**
 * Generate a CSRF token
 * Uses Web Crypto API for Edge Runtime compatibility
 */
export function generateCSRFToken(): string {
  // Use Web Crypto API which is available in Edge Runtime
  const array = new Uint8Array(32)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array)
  } else {
    // Fallback for Node.js runtime (not used in middleware)
    // This is a simple fallback, but middleware should use Edge Runtime
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256)
    }
  }
  return Array.from(array)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Store CSRF token for a session
 */
export function storeCSRFToken(sessionId: string, token: string): void {
  csrfTokens.set(sessionId, {
    token,
    expiresAt: Date.now() + CSRF_TOKEN_EXPIRY,
  })
  
  // Clean up expired tokens periodically
  if (csrfTokens.size > 1000) {
    const now = Date.now()
    for (const [id, data] of Array.from(csrfTokens.entries())) {
      if (data.expiresAt < now) {
        csrfTokens.delete(id)
      }
    }
  }
}

/**
 * Verify CSRF token for a session
 */
export function verifyCSRFToken(sessionId: string, token: string): boolean {
  const stored = csrfTokens.get(sessionId)
  if (!stored) {
    return false
  }
  
  if (stored.expiresAt < Date.now()) {
    csrfTokens.delete(sessionId)
    return false
  }
  
  return stored.token === token
}

/**
 * Validate Origin header to prevent CSRF attacks
 */
export function validateOrigin(req: NextRequest): { valid: boolean; origin?: string } {
  const origin = req.headers.get('origin')
  const referer = req.headers.get('referer')
  const host = req.headers.get('host')
  
  // Get allowed origins from environment
  const allowedOrigins = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
  ].filter(Boolean) as string[]
  
  // For same-origin requests, origin might be null (browsers omit it for same-origin)
  // If origin is null but we have a referer or host, check if it matches the request URL
  if (!origin) {
    // Check if referer matches the request host (same-origin request)
    if (referer && host) {
      try {
        const refererUrl = new URL(referer)
        // If referer host matches request host, it's a same-origin request
        if (refererUrl.host === host) {
          return { valid: true, origin: refererUrl.origin }
        }
      } catch {
        // Invalid referer URL, continue to other checks
      }
    }
    
    // If no origin and no referer, but we're checking a request to our own API,
    // it's likely a same-origin request (browsers omit origin for same-origin)
    if (!referer && host) {
      // Check if host matches any allowed origin
      const isValid = allowedOrigins.some(allowed => {
        try {
          const allowedUrl = new URL(allowed)
          return allowedUrl.host === host
        } catch {
          return false
        }
      })
      
      if (isValid) {
        return { valid: true }
      }
    }
    
    // If still no origin/referer, allow it (same-origin form submission)
    if (!referer) {
      return { valid: true }
    }
  }
  
  if (origin) {
    // Check if origin is in allowed list
    const isValid = allowedOrigins.some(allowed => {
      try {
        const originUrl = new URL(origin)
        const allowedUrl = new URL(allowed)
        return originUrl.origin === allowedUrl.origin
      } catch {
        return false
      }
    })
    
    if (isValid) {
      return { valid: true, origin }
    }
    
    // Also check if origin matches the request host (same-origin)
    if (host) {
      try {
        const originUrl = new URL(origin)
        if (originUrl.host === host) {
          return { valid: true, origin }
        }
      } catch {
        // Invalid origin URL
      }
    }
  }
  
  // Fallback to referer check
  if (referer) {
    try {
      const refererUrl = new URL(referer)
      const isValid = allowedOrigins.some(allowed => {
        try {
          const allowedUrl = new URL(allowed)
          return refererUrl.origin === allowedUrl.origin
        } catch {
          return false
        }
      })
      
      if (isValid) {
        return { valid: true, origin: refererUrl.origin }
      }
      
      // Also check if referer host matches request host
      if (host && refererUrl.host === host) {
        return { valid: true, origin: refererUrl.origin }
      }
    } catch {
      // Invalid referer URL
    }
  }
  
  return { valid: false }
}

/**
 * CSRF protection middleware for state-changing operations
 * Use this for POST, PUT, DELETE, PATCH requests
 */
export async function requireCSRF(
  req: NextRequest
): Promise<{ valid: boolean; response?: NextResponse }> {
  // Skip CSRF check for GET, HEAD, OPTIONS
  const method = req.method.toUpperCase()
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return { valid: true }
  }
  
  // Validate Origin header
  const originValidation = validateOrigin(req)
  if (!originValidation.valid) {
    return {
      valid: false,
      response: NextResponse.json(
        { error: 'Invalid origin. CSRF protection triggered.' },
        { status: 403 }
      ),
    }
  }
  
  // For API routes, we rely on SameSite cookies and Origin validation
  // Additional CSRF token validation can be added for critical operations
  return { valid: true }
}

/**
 * Get CSRF token for current session
 * Note: This function requires getServerSession which cannot be used in Edge runtime (middleware)
 * If you need this function, import it from a separate file that's not used in middleware
 */
// export async function getCSRFToken(req: NextRequest): Promise<string | null> {
//   const session = await getServerSession(authOptions)
//   if (!session?.user?.id) {
//     return null
//   }
//   
//   const stored = csrfTokens.get(session.user.id)
//   if (stored && stored.expiresAt > Date.now()) {
//     return stored.token
//   }
//   
//   // Generate new token
//   const token = generateCSRFToken()
//   storeCSRFToken(session.user.id, token)
//   return token
// }


