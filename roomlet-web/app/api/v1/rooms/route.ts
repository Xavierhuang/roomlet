import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { sanitizeText } from '@/lib/sanitize'
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limit'
import { AppError } from '@/lib/errors'
import { z } from 'zod'

const RoomCreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(10).max(5000),
  price: z.number().positive().optional(), // For backward compatibility
  minPrice: z.number().positive().optional(),
  maxPrice: z.number().positive().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  bedrooms: z.number().int().min(0),
  bathrooms: z.number().min(0),
  squareFeet: z.number().int().positive().optional(),
  propertyType: z.string().optional(),
  availableFrom: z.string().optional(),
  availableUntil: z.string().optional(),
  leaseDuration: z.string().optional(),
  utilitiesIncluded: z.boolean().default(false),
  petFriendly: z.boolean().default(false),
  smokingAllowed: z.boolean().default(false),
  furnished: z.boolean().default(false),
  amenities: z.array(z.string()).default([]),
  imageIds: z.array(z.string()).optional(),
}).refine((data) => {
  // Either price (old format) or both minPrice and maxPrice (new format) must be provided
  if (data.price) return true
  if (data.minPrice && data.maxPrice) {
    return data.minPrice <= data.maxPrice
  }
  return false
}, {
  message: "Either 'price' or both 'minPrice' and 'maxPrice' must be provided, and minPrice must be <= maxPrice"
})

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    
    const rateLimitResponse = await rateLimit(req, rateLimitConfigs.task, user.id)
    if (rateLimitResponse) {
      return rateLimitResponse
    }
    
    const body = await req.json()
    const validation = RoomCreateSchema.safeParse(body)
    
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validation.error.errors },
        { status: 400 }
      )
    }
    
    const validatedData = validation.data
    
    const title = sanitizeText(validatedData.title)
    const description = sanitizeText(validatedData.description)
    
    // Get image URLs from attachment IDs if provided
    let images: string[] = []
    if (validatedData.imageIds && validatedData.imageIds.length > 0) {
      const attachments = await prisma.attachment.findMany({
        where: { id: { in: validatedData.imageIds } },
        select: { url: true },
      })
      images = attachments.map(a => a.url)
    }
    
    // Use minPrice if provided, otherwise fall back to price for backward compatibility
    const price = validatedData.minPrice || validatedData.price || 0
    
    const room = await prisma.roomListing.create({
      data: {
        title,
        description,
        ownerId: user.id,
        price: price,
        address: validatedData.address || '',
        city: validatedData.city || null,
        state: validatedData.state || null,
        zipCode: validatedData.zipCode || null,
        bedrooms: validatedData.bedrooms,
        bathrooms: validatedData.bathrooms,
        squareFeet: validatedData.squareFeet || null,
        propertyType: validatedData.propertyType || null,
        availableFrom: validatedData.availableFrom ? new Date(validatedData.availableFrom) : null,
        availableUntil: validatedData.availableUntil ? new Date(validatedData.availableUntil) : null,
        leaseDuration: validatedData.leaseDuration || null,
        utilitiesIncluded: validatedData.utilitiesIncluded,
        petFriendly: validatedData.petFriendly,
        smokingAllowed: validatedData.smokingAllowed,
        furnished: validatedData.furnished,
        amenities: validatedData.amenities,
        images: images.length > 0 ? images : undefined,
        status: 'AVAILABLE',
        attachments: validatedData.imageIds && validatedData.imageIds.length > 0
          ? {
              connect: validatedData.imageIds.map((id: string) => ({ id })),
            }
          : undefined,
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            rating: true,
            ratingCount: true,
          },
        },
        attachments: {
          select: {
            id: true,
            url: true,
            filename: true,
            mimeType: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            messages: true,
            inquiries: true,
          },
        },
      },
    })
    
    return NextResponse.json(room, { status: 201 })
  } catch (error: any) {
    console.error('Error creating room:', error)
    
    // Handle AppError instances (from suspension check, etc.)
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.message, code: error.code, details: error.details },
        { status: error.statusCode }
      )
    }
    
    // Handle string error messages
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    if (error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    return NextResponse.json(
      { error: 'Internal server error', details: process.env.NODE_ENV === 'development' ? error?.message : undefined },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req).catch(() => null)
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const location = searchParams.get('location')
    const city = searchParams.get('city')
    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')
    const bedrooms = searchParams.get('bedrooms')
    const limit = searchParams.get('limit')
    const myRooms = searchParams.get('myRooms') === 'true'
    const search = searchParams.get('search') // Text search in title/description

    const where: any = {}

    if (myRooms) {
      if (!user) {
        return NextResponse.json(
          { error: 'Authentication required to view your rooms' },
          { status: 401 }
        )
      }
      // Since anyone can create rooms, check ownerId for all users
      // Also check renterId in case they have rented rooms
      where.OR = [
        { ownerId: user.id },
        { renterId: user.id }
      ]
    } else if (status) {
      where.status = status
    } else if (!myRooms && !user) {
      where.status = 'AVAILABLE'
    }

    if (city) {
      where.city = { contains: city, mode: 'insensitive' }
    }

    if (location) {
      where.OR = [
        { city: { contains: location, mode: 'insensitive' } },
        { state: { contains: location, mode: 'insensitive' } },
        { address: { contains: location, mode: 'insensitive' } },
      ]
    }

    if (minPrice) {
      where.price = { ...where.price, gte: parseFloat(minPrice) }
    }

    if (maxPrice) {
      where.price = { ...where.price, lte: parseFloat(maxPrice) }
    }

    if (bedrooms) {
      where.bedrooms = parseInt(bedrooms)
    }

    // Text search in title and description
    if (search) {
      const searchTerms = search.split(' ').filter(term => term.length > 2)
      if (searchTerms.length > 0) {
        where.AND = [
          ...(where.AND || []),
          {
            OR: searchTerms.flatMap(term => [
              { title: { contains: term, mode: 'insensitive' } },
              { description: { contains: term, mode: 'insensitive' } },
            ]),
          },
        ]
      }
    }

    const rooms = await prisma.roomListing.findMany({
      where,
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            rating: true,
            ratingCount: true,
          },
        },
        _count: {
          select: {
            messages: true,
            inquiries: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit ? parseInt(limit) : 50,
    })

    return NextResponse.json(rooms)
  } catch (error: any) {
    console.error('Error fetching rooms:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error?.message : undefined
      },
      { status: 500 }
    )
  }
}

