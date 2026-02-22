import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const RegisterDeviceSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(['ios', 'android']),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const body = await req.json();
    
    const validation = RegisterDeviceSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.errors },
        { status: 400 }
      );
    }

    const { token, platform } = validation.data;

    // Upsert device token (update if exists, create if new)
    await prisma.deviceToken.upsert({
      where: { token },
      update: {
        userId: user.id,
        platform,
        active: true,
        updatedAt: new Date(),
      },
      create: {
        userId: user.id,
        token,
        platform,
        active: true,
      },
    });

    return NextResponse.json({});
  } catch (error: any) {
    console.error('Error registering device:', error);
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


