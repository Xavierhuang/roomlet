//
//  AppDelegate.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import UIKit
import UserNotifications

class AppDelegate: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    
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
        
        // Register token with backend only if user is logged in
        Task {
            // Only register if user is authenticated
            guard APIService.shared.authToken != nil else {
                print("Skipping device token registration - user not logged in")
                return
            }
            
            do {
                try await APIService.shared.registerDeviceToken(token)
                print("Device token registered successfully")
            } catch {
                print("Failed to register device token: \(error)")
            }
        }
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
    
    // MARK: - Notification Handling
    
    private func handleNotificationTap(userInfo: [AnyHashable: Any]) {
        guard let type = userInfo["type"] as? String else { return }
        
        switch type {
        case "message":
            if let roomId = userInfo["roomId"] as? String {
                NotificationCenter.default.post(
                    name: .navigateToChat,
                    object: nil,
                    userInfo: ["roomId": roomId]
                )
            }
        case "match":
            NotificationCenter.default.post(name: .navigateToMatches, object: nil)
        case "room_inquiry":
            if let roomId = userInfo["roomId"] as? String {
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

// MARK: - Notification Names
extension Notification.Name {
    static let navigateToChat = Notification.Name("navigateToChat")
    static let navigateToMatches = Notification.Name("navigateToMatches")
    static let navigateToRoom = Notification.Name("navigateToRoom")
}








