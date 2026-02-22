import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helpers';
import { sendAPNsNotificationToUser } from '@/lib/apns';

/**
 * Test endpoint to send a push notification to the current user
 * POST /api/v1/test/push-notification
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    
    // Send a test notification
    const success = await sendAPNsNotificationToUser(
      user.id,
      'Test Notification',
      'This is a test push notification from Roomlet!',
      `${process.env.NEXT_PUBLIC_APP_URL || 'https://roomlet.com'}/dashboard`
    );

    if (success) {
      return NextResponse.json({ 
        success: true, 
        message: 'Test notification sent successfully' 
      });
    } else {
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to send notification. Check if device token is registered.' 
      }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Test push notification error:', error);
    return NextResponse.json({ 
      success: false, 
      error: error.message || 'Failed to send test notification',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}

/**
 * GET endpoint to check APNs configuration
 * GET /api/v1/test/push-notification
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const { prisma } = await import('@/lib/prisma');
    
    // Check if user has device tokens
    const deviceTokens = await prisma.deviceToken.findMany({
      where: {
        userId: user.id,
        platform: 'ios',
        active: true,
      },
    });

    // Check APNs configuration
    const apnsConfigured = !!(
      process.env.APNS_KEY_PATH &&
      process.env.APNS_KEY_ID &&
      process.env.APNS_TEAM_ID
    );

    // Try to read the key file
    let keyFileExists = false;
    let keyFileReadable = false;
    if (process.env.APNS_KEY_PATH) {
      const fs = await import('fs');
      try {
        keyFileExists = fs.existsSync(process.env.APNS_KEY_PATH);
        if (keyFileExists) {
          fs.readFileSync(process.env.APNS_KEY_PATH, 'utf8');
          keyFileReadable = true;
        }
      } catch (error) {
        // File exists but can't be read
      }
    }

    return NextResponse.json({
      apnsConfigured,
      keyFileExists,
      keyFileReadable,
      keyPath: process.env.APNS_KEY_PATH || 'Not set',
      keyId: process.env.APNS_KEY_ID || 'Not set',
      teamId: process.env.APNS_TEAM_ID || 'Not set',
      bundleId: process.env.APNS_BUNDLE_ID || 'Not set',
      deviceTokensCount: deviceTokens.length,
      deviceTokens: deviceTokens.map(dt => ({
        id: dt.id,
        platform: dt.platform,
        active: dt.active,
        createdAt: dt.createdAt,
      })),
    });
  } catch (error: any) {
    console.error('APNs config check error:', error);
    return NextResponse.json({ 
      error: error.message || 'Failed to check APNs configuration' 
    }, { status: 500 });
  }
}


