import Redis from 'ioredis'

/**
 * Redis Client Configuration
 * Supports both Redis URL and individual connection parameters
 * 
 * For local development, Redis is optional. If not available, the app
 * will use in-memory rate limiting instead.
 */

let redisClient: Redis | null = null
let redisConnectionAttempted = false
const isDevelopment = process.env.NODE_ENV === 'development'

/**
 * Get or create Redis client instance
 * Uses singleton pattern to reuse connection
 * Only connects if Redis is explicitly configured via environment variables
 */
export function getRedisClient(): Redis | null {
  // If Redis is explicitly disabled, return null
  if (process.env.REDIS_DISABLED === 'true') {
    return null
  }

  // If client already exists, return it
  if (redisClient) {
    return redisClient
  }

  // Check if Redis is configured
  const redisUrl = process.env.REDIS_URL
  const redisHost = process.env.REDIS_HOST

  // Only attempt connection if Redis is explicitly configured
  if (!redisUrl && !redisHost) {
    if (isDevelopment && !redisConnectionAttempted) {
      console.log('Redis not configured - using in-memory rate limiting for local development')
      redisConnectionAttempted = true
    }
    return null
  }

  // Prevent multiple connection attempts
  if (redisConnectionAttempted) {
    return redisClient
  }

  redisConnectionAttempted = true

  try {
    if (redisUrl) {
      redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
          const delay = Math.min(times * 50, 2000)
          return delay
        },
        reconnectOnError(err) {
          const targetError = 'READONLY'
          if (err.message.includes(targetError)) {
            return true // Reconnect on READONLY error
          }
          return false
        },
        lazyConnect: true, // Don't connect immediately
        enableOfflineQueue: false, // Don't queue commands when disconnected
      })
    } else {
      // Fallback to individual connection parameters
      redisClient = new Redis({
        host: redisHost || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD || undefined,
        db: parseInt(process.env.REDIS_DB || '0'),
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
          const delay = Math.min(times * 50, 2000)
          return delay
        },
        reconnectOnError(err) {
          const targetError = 'READONLY'
          if (err.message.includes(targetError)) {
            return true
          }
          return false
        },
        lazyConnect: true, // Don't connect immediately
        enableOfflineQueue: false, // Don't queue commands when disconnected
      })
    }

    // Handle connection events
    redisClient.on('connect', () => {
      if (!isDevelopment) {
        console.log('Redis client connected')
      }
    })

    redisClient.on('error', (err) => {
      // Only log errors in development if Redis was explicitly configured
      if (isDevelopment && (redisUrl || redisHost)) {
        // Suppress connection refused errors in development if Redis isn't running
        if (err.message.includes('ECONNREFUSED') || (err as any).code === 'ECONNREFUSED') {
          // Silently handle - will fall back to in-memory
          return
        }
      }
      // Log other errors
      if (!isDevelopment || (redisUrl || redisHost)) {
        console.error('Redis client error:', err.message)
      }
    })

    redisClient.on('close', () => {
      if (!isDevelopment) {
        console.log('Redis client connection closed')
      }
    })

    return redisClient
  } catch (error) {
    console.warn('Failed to create Redis client:', error)
    redisClient = null
    return null
  }
}

/**
 * Check if Redis is available
 */
export async function isRedisAvailable(): Promise<boolean> {
  try {
    const client = getRedisClient()
    if (!client) {
      return false
    }
    
    // Try to ping Redis (this will connect if not already connected)
    await client.ping()
    return true
  } catch (error) {
    // Silently fail in development
    if (!isDevelopment) {
      console.warn('Redis not available, falling back to in-memory rate limiting')
    }
    return false
  }
}

/**
 * Gracefully close Redis connection
 */
export async function closeRedisConnection(): Promise<void> {
  if (redisClient) {
    await redisClient.quit()
    redisClient = null
  }
}







