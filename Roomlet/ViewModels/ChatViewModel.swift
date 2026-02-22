//
//  ChatViewModel.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation
import Combine

@MainActor
class ChatListViewModel: ObservableObject {
    @Published var conversations: [ConversationsResponse.ConversationData] = []
    @Published var isLoading = false
    @Published var error: String?
    
    private let apiService = APIService.shared
    
    init() {
        // Start with empty array - will load from API
        #if DEBUG
        // Only use sample data in debug mode for SwiftUI previews
        conversations = [
            ConversationsResponse.ConversationData(
                roomId: "1",
                room: Room.sample,
                otherUser: User.samples[1],
                lastMessage: Message.sample,
                unreadCount: 2
            ),
            ConversationsResponse.ConversationData(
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
        #else
        conversations = []
        #endif
    }
    
    func fetchConversations() async {
        isLoading = true
        error = nil
        
        do {
            let response = try await apiService.fetchConversations()
            conversations = response.conversations
        } catch {
            self.error = error.localizedDescription
            #if DEBUG
            // Fall back to sample data in debug mode when API fails
            if conversations.isEmpty {
                conversations = [
                    ConversationsResponse.ConversationData(
                        roomId: "1",
                        room: Room.sample,
                        otherUser: User.samples[1],
                        lastMessage: Message.sample,
                        unreadCount: 2
                    ),
                    ConversationsResponse.ConversationData(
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
            #endif
        }
        
        isLoading = false
    }
}

@MainActor
class ChatConversationViewModel: ObservableObject {
    @Published var messages: [Message] = []
    @Published var isLoading = false
    @Published var error: String?
    @Published var isTyping = false
    @Published var isOnline = true
    
    private let roomId: String
    private let apiService = APIService.shared
    
    init(roomId: String) {
        self.roomId = roomId
        // Start with empty array - will load from API
        #if DEBUG
        // Only use sample messages in debug mode for SwiftUI previews
        messages = Message.samples
        #else
        messages = []
        #endif
    }
    
    func fetchMessages() async {
        isLoading = true
        error = nil
        
        do {
            messages = try await apiService.fetchMessages(roomId: roomId)
            // Mark as read
            try? await apiService.markMessagesAsRead(roomId: roomId)
        } catch {
            self.error = error.localizedDescription
            #if DEBUG
            // Only keep sample data in debug mode on error
            if messages.isEmpty {
                messages = Message.samples
            }
            #endif
        }
        
        isLoading = false
    }
    
    func sendMessage(_ content: String) async {
        let tempId = UUID().uuidString
        let tempMessage = Message(
            id: tempId,
            roomId: roomId,
            senderId: APIService.shared.currentUser?.id ?? "1",
            receiverId: nil,
            content: content,
            createdAt: ISO8601DateFormatter().string(from: Date()),
            readAt: nil,
            sender: APIService.shared.currentUser,
            receiver: nil
        )
        
        // Optimistic update
        messages.append(tempMessage)
        
        do {
            let sentMessage = try await apiService.sendMessage(roomId: roomId, content: content)
            // Replace temp message with real one
            if let index = messages.firstIndex(where: { $0.id == tempId }) {
                messages[index] = sentMessage
            }
        } catch {
            // Remove temp message on failure
            messages.removeAll { $0.id == tempId }
            self.error = error.localizedDescription
        }
    }
}




