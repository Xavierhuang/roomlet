# iOS Push Notifications Setup Guide

This guide explains how to integrate push notifications into your Swift iOS app for Roomlet.

## Overview

Roomlet uses Apple Push Notification service (APNs) for iOS push notifications. The backend is already configured to send notifications - you just need to integrate it into your iOS app.

## Prerequisites

1. Apple Developer Account ($99/year)
2. Xcode 15+ installed
3. Physical iOS device (push notifications don't work on simulators)
4. Your app's Bundle Identifier

---

## Step 1: Create APNs Key in Apple Developer Portal

1. Go to [Apple Developer Portal](https://developer.apple.com/account)
2. Navigate to **Certificates, Identifiers & Profiles**
3. Click **Keys** in the sidebar
4. Click the **+** button to create a new key
5. Enter a name (e.g., "Roomlet Push Key")
6. Check **Apple Push Notifications service (APNs)**
7. Click **Continue**, then **Register**
8. **Download the .p8 file** - you can only download this once!
9. Note the **Key ID** shown on the page
10. Note your **Team ID** (found in Membership details)

---

## Step 2: Configure Your iOS App

### 2.1 Enable Push Notifications Capability

1. Open your Xcode project
2. Select your app target
3. Go to **Signing & Capabilities** tab
4. Click **+ Capability**
5. Add **Push Notifications**
6. Add **Background Modes** and check **Remote notifications**

### 2.2 Add Required Code

**AppDelegate.swift:**

```swift
import UIKit
import UserNotifications

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        
        // Set notification delegate
        UNUserNotificationCenter.current().delegate = self
        
        // Request notification permissions
        requestNotificationPermission()
        
        return true
    }
    
    // MARK: - Push Notifications
    
    func requestNotificationPermission() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
            if granted {
                DispatchQueue.main.async {
                    UIApplication.shared.registerForRemoteNotifications()
                }
            }
            if let error = error {
                print("Notification permission error: \(error)")
            }
        }
    }
    
    // Called when device token is received
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        let token = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
        print("Device Token: \(token)")
        
        // Register token with your backend
        registerDeviceToken(token)
    }
    
    // Called if registration fails
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        print("Failed to register for notifications: \(error)")
    }
    
    // Handle notification when app is in foreground
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .badge, .sound])
    }
    
    // Handle notification tap
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        let userInfo = response.notification.request.content.userInfo
        handleNotificationTap(userInfo: userInfo)
        completionHandler()
    }
    
    // MARK: - Backend Integration
    
    func registerDeviceToken(_ token: String) {
        guard let authToken = UserDefaults.standard.string(forKey: "authToken") else {
            print("No auth token available")
            return
        }
        
        let url = URL(string: "https://your-domain.com/api/v1/devices/register")!
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(authToken)", forHTTPHeaderField: "Authorization")
        
        let body: [String: Any] = [
            "token": token,
            "platform": "ios"
        ]
        
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        
        URLSession.shared.dataTask(with: request) { data, response, error in
            if let error = error {
                print("Failed to register device: \(error)")
                return
            }
            print("Device token registered successfully")
        }.resume()
    }
    
    func handleNotificationTap(userInfo: [AnyHashable: Any]) {
        // Handle different notification types
        if let type = userInfo["type"] as? String {
            switch type {
            case "message":
                if let roomId = userInfo["roomId"] as? String {
                    // Navigate to chat
                    NotificationCenter.default.post(
                        name: .navigateToChat,
                        object: nil,
                        userInfo: ["roomId": roomId]
                    )
                }
            case "match":
                // Navigate to matches
                NotificationCenter.default.post(name: .navigateToMatches, object: nil)
            case "room_inquiry":
                if let roomId = userInfo["roomId"] as? String {
                    // Navigate to room
                    NotificationCenter.default.post(
                        name: .navigateToRoom,
                        object: nil,
                        userInfo: ["roomId": roomId]
                    )
                }
            default:
                break
            }
        }
    }
}

// Notification names for navigation
extension Notification.Name {
    static let navigateToChat = Notification.Name("navigateToChat")
    static let navigateToMatches = Notification.Name("navigateToMatches")
    static let navigateToRoom = Notification.Name("navigateToRoom")
}
```

---

## Step 3: Configure Backend Environment

Add these environment variables to your backend `.env` file:

```env
# APNs Configuration
APNS_KEY_ID=YOUR_KEY_ID_FROM_STEP_1
APNS_TEAM_ID=YOUR_TEAM_ID
APNS_BUNDLE_ID=com.yourcompany.roomlet
APNS_PRODUCTION=false  # Set to true for production
```

Place your `.p8` key file in the project root as `apns-key.p8`.

---

## Step 4: API Endpoints

### Register Device Token

```
POST /api/v1/devices/register
Authorization: Bearer <user_token>

{
  "token": "device_token_string",
  "platform": "ios"
}
```

### Test Push Notification

```
POST /api/v1/test/push-notification
Authorization: Bearer <user_token>

{
  "title": "Test Notification",
  "body": "This is a test push notification"
}
```

---

## Step 5: Notification Types

The backend sends different notification types:

| Type | Description | Payload |
|------|-------------|---------|
| `message` | New chat message | `roomId`, `senderId`, `senderName` |
| `match` | New roommate match | `matchId`, `userId` |
| `room_inquiry` | Someone inquired about your room | `roomId`, `renterId` |
| `room_booked` | Room booking confirmed | `roomId`, `transactionId` |
| `review` | New review received | `reviewId`, `rating` |

---

## Step 6: SwiftUI Integration (Optional)

If using SwiftUI, create a notification manager:

```swift
import SwiftUI
import Combine

class NotificationManager: ObservableObject {
    @Published var pendingNavigation: NavigationDestination?
    
    enum NavigationDestination {
        case chat(roomId: String)
        case matches
        case room(roomId: String)
    }
    
    init() {
        setupObservers()
    }
    
    private func setupObservers() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleChatNavigation),
            name: .navigateToChat,
            object: nil
        )
        
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleMatchesNavigation),
            name: .navigateToMatches,
            object: nil
        )
        
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleRoomNavigation),
            name: .navigateToRoom,
            object: nil
        )
    }
    
    @objc private func handleChatNavigation(_ notification: Notification) {
        if let roomId = notification.userInfo?["roomId"] as? String {
            pendingNavigation = .chat(roomId: roomId)
        }
    }
    
    @objc private func handleMatchesNavigation(_ notification: Notification) {
        pendingNavigation = .matches
    }
    
    @objc private func handleRoomNavigation(_ notification: Notification) {
        if let roomId = notification.userInfo?["roomId"] as? String {
            pendingNavigation = .room(roomId: roomId)
        }
    }
}

// Usage in your main view:
struct ContentView: View {
    @StateObject private var notificationManager = NotificationManager()
    @State private var selectedTab = 0
    
    var body: some View {
        TabView(selection: $selectedTab) {
            FeedView()
                .tabItem { Label("Feed", systemImage: "house") }
                .tag(0)
            
            MatchView()
                .tabItem { Label("Match", systemImage: "heart") }
                .tag(1)
            
            ChatView()
                .tabItem { Label("Chat", systemImage: "message") }
                .tag(2)
            
            ProfileView()
                .tabItem { Label("Profile", systemImage: "person") }
                .tag(3)
        }
        .environmentObject(notificationManager)
        .onChange(of: notificationManager.pendingNavigation) { destination in
            handleNavigation(destination)
        }
    }
    
    private func handleNavigation(_ destination: NotificationManager.NavigationDestination?) {
        guard let destination = destination else { return }
        
        switch destination {
        case .chat:
            selectedTab = 2
        case .matches:
            selectedTab = 1
        case .room:
            selectedTab = 0
        }
        
        // Clear pending navigation
        notificationManager.pendingNavigation = nil
    }
}
```

---

## Step 7: Testing

### Using the Test Endpoint

```bash
curl -X POST https://your-domain.com/api/v1/test/push-notification \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title": "Test", "body": "Hello from Roomlet!"}'
```

### Testing Checklist

- [ ] App requests notification permission on first launch
- [ ] Device token is successfully registered with backend
- [ ] Test notification appears when app is in background
- [ ] Test notification appears when app is in foreground
- [ ] Tapping notification navigates to correct screen
- [ ] Badge count updates correctly

---

## Troubleshooting

### Common Issues

1. **"Failed to register for notifications"**
   - Ensure Push Notifications capability is enabled
   - Verify your provisioning profile includes push notifications

2. **"Device token not received"**
   - You must test on a physical device
   - Check that your Bundle ID matches the APNs key configuration

3. **"Notifications not arriving"**
   - Verify the .p8 key file is correctly placed
   - Check that APNS_KEY_ID and APNS_TEAM_ID are correct
   - For production, ensure APNS_PRODUCTION=true

4. **"Invalid token" from backend**
   - The device token format may have changed - ensure you're converting Data to hex string correctly

---

## Security Considerations

1. **Never commit the .p8 key file** to version control
2. Store the key securely (e.g., environment variables, secrets manager)
3. Rotate keys periodically
4. Use HTTPS for all API calls
5. Validate user authentication before sending notifications

---

## Resources

- [Apple Push Notification Service Documentation](https://developer.apple.com/documentation/usernotifications)
- [Setting Up Remote Notifications](https://developer.apple.com/documentation/usernotifications/setting_up_a_remote_notification_server)
- [Establishing a Token-Based Connection to APNs](https://developer.apple.com/documentation/usernotifications/setting_up_a_remote_notification_server/establishing_a_token-based_connection_to_apns)

