import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const sampleRooms = [
  {
    title: 'Cozy Studio Apartment in Manhattan',
    description: 'Beautiful studio apartment in the heart of Manhattan. Perfect for a single professional. Close to subway, restaurants, and shopping. Recently renovated with modern amenities.',
    address: '123 Broadway',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    price: 1800,
    bedrooms: 0,
    bathrooms: 1,
    squareFeet: 450,
    propertyType: 'Studio',
    amenities: ['WiFi', 'Air Conditioning', 'Laundry', 'Dishwasher'],
    utilitiesIncluded: false,
    petFriendly: false,
    smokingAllowed: false,
    furnished: true,
    leaseDuration: '12 months',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Spacious 2BR in Brooklyn Heights',
    description: 'Stunning 2-bedroom apartment with amazing city views. Hardwood floors, high ceilings, and lots of natural light. Great neighborhood with parks and cafes nearby.',
    address: '456 Montague St',
    city: 'Brooklyn',
    state: 'NY',
    zipCode: '11201',
    price: 2500,
    bedrooms: 2,
    bathrooms: 1.5,
    squareFeet: 950,
    propertyType: 'Apartment',
    amenities: ['WiFi', 'Parking', 'Laundry', 'Dishwasher', 'Balcony'],
    utilitiesIncluded: true,
    petFriendly: true,
    smokingAllowed: false,
    furnished: false,
    leaseDuration: '12 months',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Modern Room in Shared Apartment',
    description: 'Private room in a 3-bedroom shared apartment. Common areas include fully equipped kitchen and living room. Great for students or young professionals.',
    address: '789 5th Ave',
    city: 'New York',
    state: 'NY',
    zipCode: '10022',
    price: 1200,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 200,
    propertyType: 'Room',
    amenities: ['WiFi', 'Air Conditioning', 'Laundry', 'Furnished Room'],
    utilitiesIncluded: true,
    petFriendly: false,
    smokingAllowed: false,
    furnished: true,
    leaseDuration: 'Flexible',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Luxury 1BR with Rooftop Access',
    description: 'Premium 1-bedroom apartment in a luxury building. Features include rooftop terrace, gym access, doorman, and concierge service. Perfect for professionals.',
    address: '321 Park Ave',
    city: 'New York',
    state: 'NY',
    zipCode: '10017',
    price: 3200,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 750,
    propertyType: 'Apartment',
    amenities: ['WiFi', 'Parking', 'Gym', 'Rooftop', 'Doorman', 'Concierge'],
    utilitiesIncluded: true,
    petFriendly: true,
    smokingAllowed: false,
    furnished: false,
    leaseDuration: '12 months',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Affordable Room Near Columbia University',
    description: 'Budget-friendly room perfect for students. Walking distance to Columbia University. Shared kitchen and bathroom. Quiet neighborhood with good public transport.',
    address: '654 Amsterdam Ave',
    city: 'New York',
    state: 'NY',
    zipCode: '10025',
    price: 850,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 150,
    propertyType: 'Room',
    amenities: ['WiFi', 'Laundry'],
    utilitiesIncluded: true,
    petFriendly: false,
    smokingAllowed: false,
    furnished: true,
    leaseDuration: 'Flexible',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Charming 3BR House in Queens',
    description: 'Beautiful 3-bedroom house with backyard and garage. Great for families or roommates. Quiet residential area with easy access to Manhattan.',
    address: '987 Main St',
    city: 'Queens',
    state: 'NY',
    zipCode: '11375',
    price: 2800,
    bedrooms: 3,
    bathrooms: 2,
    squareFeet: 1400,
    propertyType: 'House',
    amenities: ['WiFi', 'Parking', 'Garage', 'Backyard', 'Dishwasher', 'Laundry'],
    utilitiesIncluded: false,
    petFriendly: true,
    smokingAllowed: false,
    furnished: false,
    leaseDuration: '12 months',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Bright Room in East Village',
    description: 'Sunny room in a vibrant East Village apartment. Great location with tons of restaurants, bars, and nightlife. Perfect for someone who loves city living.',
    address: '147 Avenue A',
    city: 'New York',
    state: 'NY',
    zipCode: '10009',
    price: 1400,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 180,
    propertyType: 'Room',
    amenities: ['WiFi', 'Air Conditioning', 'Laundry'],
    utilitiesIncluded: true,
    petFriendly: false,
    smokingAllowed: false,
    furnished: true,
    leaseDuration: '6 months',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Spacious 2BR in Williamsburg',
    description: 'Modern 2-bedroom apartment in trendy Williamsburg. Exposed brick, high ceilings, and close to the L train. Great for young professionals or couples.',
    address: '258 Bedford Ave',
    city: 'Brooklyn',
    state: 'NY',
    zipCode: '11211',
    price: 2200,
    bedrooms: 2,
    bathrooms: 1,
    squareFeet: 900,
    propertyType: 'Apartment',
    amenities: ['WiFi', 'Air Conditioning', 'Laundry', 'Dishwasher'],
    utilitiesIncluded: false,
    petFriendly: true,
    smokingAllowed: false,
    furnished: false,
    leaseDuration: '12 months',
    status: 'RENTED' as const,
  },
  {
    title: 'Cozy 1BR in Upper West Side',
    description: 'Charming 1-bedroom apartment in the Upper West Side. Close to Central Park, museums, and great restaurants. Pre-war building with character.',
    address: '369 Columbus Ave',
    city: 'New York',
    state: 'NY',
    zipCode: '10023',
    price: 1900,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 600,
    propertyType: 'Apartment',
    amenities: ['WiFi', 'Laundry', 'Dishwasher'],
    utilitiesIncluded: false,
    petFriendly: false,
    smokingAllowed: false,
    furnished: false,
    leaseDuration: '12 months',
    status: 'AVAILABLE' as const,
  },
  {
    title: 'Budget-Friendly Room in Astoria',
    description: 'Affordable room in a shared apartment in Astoria. Great neighborhood with diverse food scene. Easy commute to Manhattan. Perfect for someone on a budget.',
    address: '741 30th Ave',
    city: 'Queens',
    state: 'NY',
    zipCode: '11102',
    price: 950,
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 160,
    propertyType: 'Room',
    amenities: ['WiFi', 'Laundry'],
    utilitiesIncluded: true,
    petFriendly: false,
    smokingAllowed: false,
    furnished: true,
    leaseDuration: 'Flexible',
    status: 'AVAILABLE' as const,
  },
]

export async function POST(req: NextRequest) {
  try {
    // For development: allow unauthenticated access to seed data
    let ownerId: string
    
    // Try to get authenticated user first
    try {
      const user = await requireAuth()
      ownerId = user.id
    } catch {
      // If not authenticated, find or create a demo owner
      let demoOwner = await prisma.user.findFirst({
        where: { role: 'OWNER' },
      })
      
      if (!demoOwner) {
        demoOwner = await prisma.user.create({
          data: {
            email: 'demo-owner@roomlet.com',
            name: 'Demo Room Owner',
            role: 'OWNER',
            hashedPassword: 'demo',
            verificationStatus: 'VERIFIED',
          },
        })
      }
      ownerId = demoOwner.id
    }

    // Check if sample rooms already exist
    const existingRooms = await prisma.roomListing.count({
      where: {
        title: {
          in: sampleRooms.map(r => r.title),
        },
      },
    })

    if (existingRooms > 0) {
      return NextResponse.json({
        message: 'Sample rooms already exist',
        existingCount: existingRooms,
        suggestion: 'Delete existing rooms first or use a different account',
      })
    }

    // Create all sample rooms
    const createdRooms = []
    for (const roomData of sampleRooms) {
      const room = await prisma.roomListing.create({
        data: {
          ...roomData,
          ownerId: ownerId,
          amenities: roomData.amenities as any,
          images: [] as any,
          availableFrom: new Date(),
        },
        include: {
          owner: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      })
      createdRooms.push(room)
    }

    return NextResponse.json({
      success: true,
      message: `Created ${createdRooms.length} sample rooms`,
      rooms: createdRooms.map(r => ({
        id: r.id,
        title: r.title,
        price: r.price,
        city: r.city,
        status: r.status,
      })),
      count: createdRooms.length,
    })
  } catch (error: any) {
    console.error('Error creating sample rooms:', error)
    return NextResponse.json(
      { error: 'Failed to create sample rooms', details: error.message },
      { status: 500 }
    )
  }
}

