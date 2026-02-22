import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth-helpers'

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    
    // Only allow admins or the specific user to create sample messages
    if (user.role !== 'ADMIN' && user.email !== 'hhuangweijia@gmail.com') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      )
    }
    
    // Find hhuangweijia@gmail.com
    const worker = await prisma.user.findUnique({
      where: { email: 'hhuangweijia@gmail.com' }
    })
    
    if (!worker) {
      return NextResponse.json(
        { error: 'User hhuangweijia@gmail.com not found' },
        { status: 404 }
      )
    }
    
    // Find or get a renter user
    let renter = await prisma.user.findFirst({
      where: { 
        role: 'RENTER',
        email: { not: 'hhuangweijia@gmail.com' }
      }
    })
    
    if (!renter) {
      // Use the current user if they're a renter
      if (user.role === 'RENTER' && user.email !== 'hhuangweijia@gmail.com') {
        renter = user
      } else {
        // Create a test renter (no password needed for testing)
        renter = await prisma.user.create({
          data: {
            email: `testrenter-${Date.now()}@example.com`,
            name: 'Test Renter',
            role: 'RENTER',
            // hashedPassword is optional, so we can omit it for test users
          }
        })
      }
    }
    
    // Find or create a room listing
    let room = await prisma.roomListing.findFirst({
      where: {
        OR: [
          { ownerId: worker.id },
          { ownerId: renter.id },
        ]
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
    
    if (!room) {
      // Create a sample room listing
      room = await prisma.roomListing.create({
        data: {
          title: 'Cozy Room in Downtown Apartment',
          description: 'Beautiful room available in a modern downtown apartment. Close to public transport and amenities.',
          address: '123 Main St',
          city: 'New York',
          state: 'NY',
          price: 1200,
          bedrooms: 1,
          bathrooms: 1,
          ownerId: worker.id,
          status: 'AVAILABLE',
        }
      })
    }
    
    // Check if messages already exist for this room
    const existingMessages = await prisma.message.count({
      where: { roomId: room.id }
    })
    
    if (existingMessages > 0) {
      return NextResponse.json({
        message: 'Sample messages already exist for this room',
        roomId: room.id,
        renterId: renter.id,
        ownerId: worker.id,
        existingCount: existingMessages
      })
    }
    
    // Create sample messages
    const messages = [
      {
        content: 'Hi! I saw your room listing and I\'m very interested. Is it still available?',
        senderId: renter.id,
        receiverId: worker.id,
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
      },
      {
        content: 'Hello! Yes, the room is still available. When would you like to schedule a viewing?',
        senderId: worker.id,
        receiverId: renter.id,
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
      },
      {
        content: 'Great! I\'m available this weekend. What times work for you?',
        senderId: renter.id,
        receiverId: worker.id,
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
      },
      {
        content: 'Saturday afternoon works well for me. How about 2 PM? I can send you the exact address.',
        senderId: worker.id,
        receiverId: renter.id,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      },
      {
        content: 'Perfect! 2 PM on Saturday works for me. I\'ll see you then!',
        senderId: renter.id,
        receiverId: worker.id,
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
      },
      {
        content: 'Looking forward to meeting you! The room is on the second floor, and I\'ll be there to show you around.',
        senderId: worker.id,
        receiverId: renter.id,
        createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
      },
    ]
    
    const createdMessages = []
    for (const msg of messages) {
      const message = await prisma.message.create({
        data: {
          roomId: room.id,
          senderId: msg.senderId,
          receiverId: msg.receiverId,
          content: msg.content,
          createdAt: msg.createdAt,
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          }
        }
      })
      createdMessages.push(message)
    }
    
    return NextResponse.json({
      success: true,
      message: `Created ${createdMessages.length} sample messages`,
      roomId: room.id,
      roomTitle: room.title,
      renter: {
        id: renter.id,
        name: renter.name,
        email: renter.email,
      },
      owner: {
        id: worker.id,
        name: worker.name,
        email: worker.email,
      },
      messagesCount: createdMessages.length,
    })
  } catch (error: any) {
    console.error('Error creating sample messages:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}

