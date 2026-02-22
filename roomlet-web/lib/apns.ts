import apn from 'apn';
import fs from 'fs';
import path from 'path';
import { prisma } from './prisma';

let apnProvider: apn.Provider | null = null;

function getAPNsProvider(): apn.Provider | null {
  if (apnProvider) {
    return apnProvider;
  }

  const keyPath = process.env.APNS_KEY_PATH;
  const keyId = process.env.APNS_KEY_ID;
  const teamId = process.env.APNS_TEAM_ID;
  const bundleId = process.env.APNS_BUNDLE_ID || 'com.roomlet.app';

  if (!keyPath || !keyId || !teamId) {
    console.warn('APNs not configured - missing keyPath, keyId, or teamId');
    return null;
  }

  try {
    const key = fs.readFileSync(keyPath, 'utf8');
    
    apnProvider = new apn.Provider({
      token: {
        key,
        keyId,
        teamId,
      },
      production: process.env.NODE_ENV === 'production',
    });

    return apnProvider;
  } catch (error) {
    console.error('Failed to initialize APNs provider:', error);
    return null;
  }
}

/**
 * Send push notification directly to Apple APNs
 */
export async function sendAPNsNotification(
  deviceToken: string,
  title: string,
  body: string,
  deepLink?: string,
  badge?: number
): Promise<boolean> {
  const provider = getAPNsProvider();
  if (!provider) {
    console.warn('APNs provider not available');
    return false;
  }

  const notification = new apn.Notification();
  
  notification.alert = {
    title,
    body,
  };
  
  notification.sound = 'default';
  notification.badge = badge || 1;
  notification.topic = process.env.APNS_BUNDLE_ID || 'com.roomlet.app';
  
  // Add custom data for deep linking
  if (deepLink) {
    notification.payload = {
      deepLink,
    };
  }

  try {
    const result = await provider.send(notification, deviceToken);
    
    if (result.failed && result.failed.length > 0) {
      const failure = result.failed[0];
      console.error('APNs send failed:', failure.response?.reason || 'Unknown error');
      
      // If token is invalid, mark it as inactive in database
      if (failure.response?.reason === 'BadDeviceToken' || 
          failure.response?.reason === 'Unregistered') {
        await prisma.deviceToken.updateMany({
          where: { token: deviceToken },
          data: { active: false },
        });
      }
      
      return false;
    }
    
    if (result.sent && result.sent.length > 0) {
      console.log('✅ APNs notification sent successfully');
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Error sending APNs notification:', error);
    return false;
  }
}

/**
 * Send notification to a user (looks up their device tokens)
 */
export async function sendAPNsNotificationToUser(
  userId: string,
  title: string,
  body: string,
  deepLink?: string
): Promise<boolean> {
  // Get all active iOS device tokens for this user
  const devices = await prisma.deviceToken.findMany({
    where: {
      userId,
      platform: 'ios',
      active: true,
    },
  });

  if (devices.length === 0) {
    console.log(`No iOS devices found for user ${userId}`);
    return false;
  }

  // Send to all devices
  const results = await Promise.all(
    devices.map(device => 
      sendAPNsNotification(device.token, title, body, deepLink)
    )
  );

  return results.some(r => r === true);
}

/**
 * Send notification to multiple users
 */
export async function sendAPNsNotificationToUsers(
  userIds: string[],
  title: string,
  body: string,
  deepLink?: string
): Promise<boolean> {
  const results = await Promise.all(
    userIds.map(userId => 
      sendAPNsNotificationToUser(userId, title, body, deepLink)
    )
  );

  return results.some(r => r === true);
}


