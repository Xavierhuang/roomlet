import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params

    const renter = await prisma.user.findUnique({
      where: {
        slug: slug,
        role: 'RENTER', // Only renters have public renter profiles
      },
      select: {
        id: true,
        name: true,
        bio: true,
        avatarUrl: true,
        bannerUrl: true,
        slug: true,
        rating: true,
        ratingCount: true,
        locationLat: true,
        locationLng: true,
        verificationStatus: true,
        // Professional links (public)
        website: true,
        linkedinUrl: true,
        // Buyer-specific fields
        company: true,
        companySize: true,
        industry: true,
        projectTypes: true,
        budgetRange: true,
        preferredCommunication: true,
        typicalProjectDuration: true,
        createdAt: true,
        updatedAt: true,
        inquiries: {
          where: {
            status: { in: ['ACCEPTED', 'PENDING'] },
          },
          select: {
            id: true,
            room: {
              select: {
                id: true,
                title: true,
                price: true,
              },
            },
            createdAt: true,
            status: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 10,
        },
        _count: {
          select: {
            inquiries: {
              where: {
                status: 'ACCEPTED',
              },
            },
            reviewsGiven: true,
          },
        },
      },
    })

    if (!renter) {
      return NextResponse.json(
        { error: 'Renter profile not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(renter)
  } catch (error) {
    console.error('Error fetching buyer profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

