# Push Notifications Setup Guide

## Overview

Roomlet uses **Pusher Beams** for push notifications across web, iOS, and Android platforms. Push notifications are automatically sent when:
- A new message is received
- A new offer/request is submitted
- A task status changes
- Other important events occur

## Current Status

✅ **Web Push Notifications**: Fully configured and working
✅ **Backend Integration**: All message and request endpoints trigger push notifications
⏳ **iOS Push Notifications**: Backend supports it, needs mobile app integration
⏳ **Android Push Notifications**: Backend supports it, needs mobile app integration

## How It Works

### 1. User Subscription
- When a user logs in, their device is automatically subscribed to their user-specific interest: `user-{userId}`
- This happens in `components/PusherBeams.tsx` for web
- Mobile apps need to implement similar subscription logic

### 2. Notification Sending
- When an event occurs (e.g., new message), the backend calls `createNotification()` in `lib/notifications.ts`
- This function:
  1. Creates a notification record in the database
  2. Triggers a Pusher real-time event (for in-app notifications)
  3. Sends a push notification via Pusher Beams to the user's interest

### 3. Push Notification Format
Push notifications are sent with:
- **Title**: Based on notification type (e.g., "New Message", "Offer Received")
- **Body**: Descriptive message (e.g., "New message from John Doe")
- **Deep Link**: URL to open the relevant page (e.g., `/tasks/{taskId}`)

## Backend Configuration

### Environment Variables Required
```env
NEXT_PUBLIC_PUSHER_BEAMS_INSTANCE_ID=your_instance_id
PUSHER_BEAMS_PRIMARY_KEY=your_primary_key
```

### Supported Platforms
The backend now supports push notifications for:
- **Web**: Via service worker (already configured)
- **iOS**: Via Apple Push Notification service (APNs)
- **Android**: Via Firebase Cloud Messaging (FCM)

## Mobile App Integration (iOS)

To enable push notifications in the iOS app, you need to:

### 1. Configure APNs in Pusher Dashboard
1. Go to your Pusher Beams dashboard
2. Navigate to Settings > Apple Push Notification service
3. Upload your APNs certificate or key
4. Configure your app bundle ID

### 2. Add Push Notification Capability in Xcode
1. Open your Xcode project
2. Select your app target
3. Go to "Signing & Capabilities"
4. Click "+ Capability"
5. Add "Push Notifications"
6. Add "Background Modes" and enable "Remote notifications"

### 3. Request Permission
Add this to your iOS app (e.g., in `RoomletApp.swift` or a dedicated notification manager):

```swift
import UserNotifications

func requestNotificationPermission() {
    UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, error in
        if granted {
            print("✅ Notification permission granted")
            // Register device with Pusher Beams
            registerWithPusherBeams()
        } else {
            print("❌ Notification permission denied")
        }
    }
}
```

### 4. Register with Pusher Beams
You'll need to integrate the Pusher Beams iOS SDK:

```swift
import PushNotifications

class PushNotificationManager {
    static let shared = PushNotificationManager()
    private var beamsClient: PushNotifications?
    
    func registerWithPusherBeams() {
        guard let instanceId = Bundle.main.object(forInfoDictionaryKey: "PUSHER_BEAMS_INSTANCE_ID") as? String else {
            print("⚠️ Pusher Beams instance ID not configured")
            return
        }
        
        beamsClient = PushNotifications.shared.start(instanceId: instanceId)
        
        // Subscribe to user-specific interest
        if let userId = AuthTokenManager.shared.getUserId() {
            let interest = "user-\(userId)"
            try? beamsClient?.addDeviceInterest(interest)
        }
    }
    
    func updateUserInterest(userId: String) {
        let interest = "user-\(userId)"
        try? beamsClient?.addDeviceInterest(interest)
    }
}
```

### 5. Handle Push Notifications
Implement the notification delegate methods:

```swift
extension AppDelegate: UNUserNotificationCenterDelegate {
    func userNotificationCenter(_ center: UNUserNotificationCenter, 
                               willPresent notification: UNNotification, 
                               withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // Show notification even when app is in foreground
        completionHandler([.banner, .sound, .badge])
    }
    
    func userNotificationCenter(_ center: UNUserNotificationCenter, 
                               didReceive response: UNNotificationResponse, 
                               withCompletionHandler completionHandler: @escaping () -> Void) {
        // Handle notification tap
        let userInfo = response.notification.request.content.userInfo
        if let deepLink = userInfo["deepLink"] as? String {
            // Navigate to the deep link
            handleDeepLink(deepLink)
        }
        completionHandler()
    }
}
```

## Events That Trigger Push Notifications

### Messages
- ✅ New message received (`message_received`)
- ✅ New conversation started (`message_received`)

### Tasks & Offers
- ✅ New offer submitted (`offer_submitted`)
- ✅ Offer accepted (`offer_accepted`)
- ✅ Task created (`task_created`)
- ✅ Task status changed (various types)

### Other Events
- ✅ Payment received (`payment_received`)
- ✅ User reported (`user_reported`)
- ✅ Platform announcements (`platform_announcement`)

## Testing Push Notifications

### Web
1. Open the app in a browser
2. Allow notification permissions when prompted
3. Have another user send you a message
4. You should receive a push notification

### iOS (After Integration)
1. Build and run the app on a physical device (push notifications don't work on simulator)
2. Grant notification permissions
3. Have another user send you a message
4. You should receive a push notification

## Troubleshooting

### Not Receiving Notifications?

1. **Check Environment Variables**
   - Ensure `NEXT_PUBLIC_PUSHER_BEAMS_INSTANCE_ID` and `PUSHER_BEAMS_PRIMARY_KEY` are set

2. **Check User Subscription**
   - Verify the user is subscribed to `user-{userId}` interest
   - Check browser console (web) or Xcode console (iOS) for errors

3. **Check Notification Permissions**
   - Web: Check browser notification settings
   - iOS: Check Settings > Notifications > Roomlet

4. **Check Backend Logs**
   - Look for "Failed to send push notification" errors in server logs

5. **Verify Pusher Beams Configuration**
   - Check Pusher dashboard for device registrations
   - Verify APNs/FCM credentials are properly configured

## Next Steps

1. ✅ Backend push notification support (DONE)
2. ⏳ iOS app integration (TODO)
3. ⏳ Android app integration (TODO)
4. ⏳ Test push notifications on all platforms

