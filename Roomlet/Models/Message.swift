//
//  Message.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation

struct Message: Identifiable, Codable {
    let id: String
    let roomId: String
    let senderId: String
    let receiverId: String?
    let content: String
    let createdAt: String
    let readAt: String?
    let sender: User?
    let receiver: User?
    
    var isRead: Bool {
        readAt != nil
    }
    
    var timestamp: Date? {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter.date(from: createdAt) ?? ISO8601DateFormatter().date(from: createdAt)
    }
    
    var formattedTime: String {
        guard let date = timestamp else { return "" }
        
        let calendar = Calendar.current
        let formatter = DateFormatter()
        
        if calendar.isDateInToday(date) {
            formatter.dateFormat = "h:mm a"
        } else if calendar.isDateInYesterday(date) {
            formatter.dateFormat = "'Yesterday' h:mm a"
        } else {
            formatter.dateFormat = "MMM d, h:mm a"
        }
        
        return formatter.string(from: date)
    }
}

struct Conversation: Identifiable {
    let id: String
    let roomId: String?
    let room: Room?
    let otherUser: User?
    let lastMessage: Message?
    let unreadCount: Int
    
    var isOnline: Bool {
        // In production, this would come from presence data
        return Bool.random()
    }
}

// MARK: - Sample Data
extension Message {
    static let sample = Message(
        id: "1",
        roomId: "1",
        senderId: "2",
        receiverId: "1",
        content: "That place looks sick!! When can we tour?",
        createdAt: ISO8601DateFormatter().string(from: Date().addingTimeInterval(-120)),
        readAt: nil,
        sender: User.samples[1],
        receiver: User.sample
    )
    
    static let samples: [Message] = [
        sample,
        Message(
            id: "2",
            roomId: "1",
            senderId: "1",
            receiverId: "2",
            content: "Hey! Thanks for reaching out. I'm free this weekend if you want to check it out.",
            createdAt: ISO8601DateFormatter().string(from: Date().addingTimeInterval(-60)),
            readAt: ISO8601DateFormatter().string(from: Date()),
            sender: User.sample,
            receiver: User.samples[1]
        ),
        Message(
            id: "3",
            roomId: "1",
            senderId: "2",
            receiverId: "1",
            content: "Saturday works! What time?",
            createdAt: ISO8601DateFormatter().string(from: Date().addingTimeInterval(-30)),
            readAt: nil,
            sender: User.samples[1],
            receiver: User.sample
        )
    ]
}

extension Conversation {
    static let samples: [Conversation] = [
        Conversation(
            id: "1",
            roomId: "1",
            room: Room.sample,
            otherUser: User.samples[1],
            lastMessage: Message.sample,
            unreadCount: 2
        ),
        Conversation(
            id: "2",
            roomId: "2",
            room: Room.samples[1],
            otherUser: User.samples[2],
            lastMessage: Message(
                id: "4",
                roomId: "2",
                senderId: "3",
                receiverId: "1",
                content: "Down to split the williamsburg spot?",
                createdAt: ISO8601DateFormatter().string(from: Date().addingTimeInterval(-3600)),
                readAt: ISO8601DateFormatter().string(from: Date()),
                sender: User.samples[2],
                receiver: User.sample
            ),
            unreadCount: 0
        )
    ]
}








