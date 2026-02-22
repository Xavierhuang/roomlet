import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params

    // Try to find by slug first, then by ID if slug doesn't exist
    // Only show WORKER role (experts), not CLIENT role (employers)
    const developer = await prisma.user.findFirst({
      where: {
        OR: [
          { slug: slug },
          { id: slug } // Fallback to ID if slug not found
        ],
        // Only show verified experts (WORKER role)
        role: 'OWNER',
        verificationStatus: 'VERIFIED',
      },
      select: {
        id: true,
        name: true,
        bio: true,
        avatarUrl: true,
        avatarCropX: true,
        avatarCropY: true,
        avatarCropScale: true,
        bannerUrl: true,
        slug: true,
        rating: true,
        ratingCount: true,
        locationLat: true,
        locationLng: true,
        verificationStatus: true,
        badgeTier: true,
        // Professional links (public)
        website: true,
        linkedinUrl: true,
        githubUrl: true,
        twitterUrl: true,
        instagramUrl: true,
        schedulingUrl: true,
        // Professional information (public)
        yearsOfExperience: true,
        education: true,
        languages: true,
        certifications: true,
        skills: true,
        reviewsReceived: {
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
          take: 10,
        },
        roomsPosted: {
          where: {
            status: 'AVAILABLE',
          },
          select: {
            id: true,
            title: true,
            price: true,
            city: true,
            bedrooms: true,
            bathrooms: true,
            images: true,
          },
          take: 5,
          orderBy: {
            createdAt: 'desc',
          },
        },
        _count: {
          select: {
            roomsPosted: {
              where: {
                status: 'RENTED',
              },
            },
            reviewsReceived: true,
          },
        },
      },
    })

    if (!developer) {
      return NextResponse.json(
        { error: 'Owner profile not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(developer)
  } catch (error) {
    console.error('Error fetching expert profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

