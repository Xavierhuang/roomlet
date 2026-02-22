//
//  ChatConversationView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct ChatConversationView: View {
    let conversation: ConversationsResponse.ConversationData
    @Environment(\.dismiss) private var dismiss
    @StateObject private var viewModel: ChatConversationViewModel
    @State private var messageText = ""
    @State private var showReportUser = false
    @State private var showBlockUser = false
    @State private var isBlocked = false
    @State private var showUnblockAlert = false
    @FocusState private var isInputFocused: Bool
    
    init(conversation: ConversationsResponse.ConversationData) {
        self.conversation = conversation
        _viewModel = StateObject(wrappedValue: ChatConversationViewModel(roomId: conversation.roomId))
    }
    
    var body: some View {
        VStack(spacing: 0) {
            // Header
            headerView
            
            // Room info card
            if let room = conversation.room {
                roomInfoCard(room)
            }
            
            // Messages
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(spacing: 8) {
                        ForEach(viewModel.messages) { message in
                            MessageBubble(
                                message: message,
                                isOwn: message.senderId == APIService.shared.currentUserId,
                                otherUser: conversation.otherUser
                            )
                        }
                        
                        // Scroll anchor
                        Color.clear
                            .frame(height: 1)
                            .id("bottom")
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                }
                .onChange(of: viewModel.messages.count) { _, _ in
                    withAnimation {
                        proxy.scrollTo("bottom", anchor: .bottom)
                    }
                }
            }
            
            // Input bar
            inputBar
        }
        .background(Color.appBackground)
        .navigationBarHidden(true)
        .safeAreaInset(edge: .bottom) {
            // Account for tab bar when keyboard is not visible
            if !isInputFocused {
                Color.clear.frame(height: 83) // Tab bar height
            }
        }
        .task {
            await checkBlockStatus()
        }
        .alert("Block User", isPresented: $showBlockUser) {
            Button("Cancel", role: .cancel) {}
            Button("Block", role: .destructive) {
                Task {
                    await blockUser()
                }
            }
        } message: {
            Text("You won't receive messages from this user. You can unblock them later.")
        }
        .alert("Unblock User", isPresented: $showUnblockAlert) {
            Button("Cancel", role: .cancel) {}
            Button("Unblock") {
                Task {
                    await unblockUser()
                }
            }
        } message: {
            Text("This user will be able to send you messages again.")
        }
        .sheet(isPresented: $showReportUser) {
            if let otherUser = conversation.otherUser {
                ReportUserView(user: otherUser)
            }
        }
        .task {
            await viewModel.fetchMessages()
        }
    }
    
    private var headerView: some View {
        HStack(spacing: 12) {
            Button(action: { dismiss() }) {
                Image(systemName: "arrow.left")
                    .font(.body.weight(.semibold))
                    .foregroundColor(.white)
                    .frame(width: 40, height: 40)
                    .background(Color.appMuted)
                    .clipShape(Circle())
            }
            
            // User info
            HStack(spacing: 10) {
                ZStack(alignment: .bottomTrailing) {
                    AvatarView(user: conversation.otherUser, size: 40)
                    
                    if viewModel.isOnline {
                        Circle()
                            .fill(Color.green)
                            .frame(width: 12, height: 12)
                            .overlay(
                                Circle()
                                    .stroke(Color.appBackground, lineWidth: 2)
                            )
                    }
                }
                
                VStack(alignment: .leading, spacing: 2) {
                    Text(conversation.otherUser?.displayName ?? "User")
                        .font(.headline)
                        .foregroundColor(.white)
                    
                    Text(viewModel.isTyping ? "typing..." : (viewModel.isOnline ? "Online" : "Offline"))
                        .font(.caption)
                        .foregroundColor(viewModel.isTyping ? .appPrimary : (viewModel.isOnline ? .green : .appMutedForeground))
                }
            }
            
            Spacer()
            
            if let otherUser = conversation.otherUser {
                Menu {
                    if isBlocked {
                        Button(action: { showUnblockAlert = true }) {
                            Label("Unblock User", systemImage: "checkmark.circle")
                        }
                    } else {
                        Button(action: { showBlockUser = true }) {
                            Label("Block User", systemImage: "hand.raised.fill")
                        }
                    }
                    Button(action: { showReportUser = true }) {
                        Label("Report User", systemImage: "exclamationmark.triangle")
                    }
                } label: {
                    Image(systemName: "ellipsis")
                        .font(.body)
                        .foregroundColor(.white)
                        .frame(width: 40, height: 40)
                        .background(Color.appMuted)
                        .clipShape(Circle())
                }
            }
        }
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .background(Color.appBackground.opacity(0.95))
    }
    
    private func roomInfoCard(_ room: Room) -> some View {
        NavigationLink(destination: RoomDetailView(room: room)) {
            HStack(spacing: 12) {
                AsyncImage(url: URL(string: room.mainImage ?? "")) { phase in
                    switch phase {
                    case .success(let image):
                        image
                            .resizable()
                            .aspectRatio(contentMode: .fill)
                    default:
                        Rectangle()
                            .fill(Color.appMuted)
                    }
                }
                .frame(width: 64, height: 64)
                .cornerRadius(8)
                
                VStack(alignment: .leading, spacing: 4) {
                    Text(room.title)
                        .font(.subheadline.weight(.medium))
                        .foregroundColor(.white)
                        .lineLimit(1)
                    
                    HStack(spacing: 4) {
                        Image(systemName: "mappin")
                            .font(.caption2)
                            .foregroundColor(.appPrimary)
                        Text(room.locationString)
                            .font(.caption)
                            .foregroundColor(.appMutedForeground)
                    }
                    
                    Text(room.formattedPrice + "/mo")
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(.appPrimary)
                }
                
                Spacer()
                
                Image(systemName: "chevron.right")
                    .font(.caption)
                    .foregroundColor(.appMutedForeground)
            }
            .padding(12)
            .background(Color.appCard)
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
        .padding(.horizontal, 16)
        .padding(.bottom, 12)
    }
    
    private var inputBar: some View {
        HStack(spacing: 8) {
            Button(action: {}) {
                Image(systemName: "paperclip")
                    .font(.title3)
                    .foregroundColor(.appMutedForeground)
                    .frame(width: 44, height: 44)
            }
            
            HStack {
                TextField("Type a message...", text: $messageText, axis: .vertical)
                    .font(.body)
                    .foregroundColor(.white)
                    .focused($isInputFocused)
                    .lineLimit(1...4)
                
                Button(action: {}) {
                    Image(systemName: "face.smiling")
                        .font(.title3)
                        .foregroundColor(.appMutedForeground)
                }
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .background(Color.appMuted)
            .cornerRadius(22)
            .overlay(
                RoundedRectangle(cornerRadius: 22)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
            
            Button(action: { sendMessage() }) {
                Image(systemName: "paperplane.fill")
                    .font(.body.weight(.semibold))
                    .foregroundColor(.white)
                    .frame(width: 44, height: 44)
                    .background(messageText.isEmpty ? AnyShapeStyle(Color.appMuted) : AnyShapeStyle(LinearGradient.pinkGradient))
                    .clipShape(Circle())
            }
            .disabled(messageText.isEmpty)
        }
        .padding(.horizontal, 16)
        .padding(.top, 12)
        .padding(.bottom, 12)
        .background(Color.appBackground)
    }
    
    private func sendMessage() {
        guard !messageText.isEmpty else { return }
        
        Task {
            await viewModel.sendMessage(messageText)
            messageText = ""
        }
    }
    
    private func checkBlockStatus() async {
        guard let otherUser = conversation.otherUser else { return }
        
        do {
            let status = try await APIService.shared.checkBlockStatus(userId: otherUser.id)
            await MainActor.run {
                isBlocked = status.isBlocked
            }
        } catch {
            print("Failed to check block status: \(error)")
        }
    }
    
    private func blockUser() async {
        guard let otherUser = conversation.otherUser else { return }
        
        do {
            _ = try await APIService.shared.blockUser(userId: otherUser.id)
            await MainActor.run {
                isBlocked = true
            }
        } catch {
            print("Failed to block user: \(error)")
        }
    }
    
    private func unblockUser() async {
        guard let otherUser = conversation.otherUser else { return }
        
        do {
            _ = try await APIService.shared.unblockUser(userId: otherUser.id)
            await MainActor.run {
                isBlocked = false
            }
        } catch {
            print("Failed to unblock user: \(error)")
        }
    }
}

struct MessageBubble: View {
    let message: Message
    let isOwn: Bool
    let otherUser: User?
    
    var body: some View {
        HStack(alignment: .bottom, spacing: 8) {
            if !isOwn {
                AvatarView(user: otherUser, size: 32)
            } else {
                Spacer()
            }
            
            VStack(alignment: isOwn ? .trailing : .leading, spacing: 4) {
                Text(message.content)
                    .font(.body)
                    .foregroundColor(isOwn ? .white : .white)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(isOwn ? LinearGradient.pinkGradient : LinearGradient(colors: [Color.appCard], startPoint: .leading, endPoint: .trailing))
                    .cornerRadius(18)
                    .cornerRadius(isOwn ? 18 : 4, corners: isOwn ? [.topLeft, .topRight, .bottomLeft] : [.topLeft, .topRight, .bottomRight])
                
                HStack(spacing: 4) {
                    Text(message.formattedTime)
                        .font(.caption2)
                        .foregroundColor(.appMutedForeground)
                    
                    if isOwn {
                        Image(systemName: message.isRead ? "checkmark.circle.fill" : "checkmark.circle")
                            .font(.caption2)
                            .foregroundColor(message.isRead ? .appPrimary : .appMutedForeground)
                    }
                }
            }
            
            if isOwn {
                // No avatar for own messages
            } else {
                Spacer()
            }
        }
    }
}

// Corner radius extension
extension View {
    func cornerRadius(_ radius: CGFloat, corners: UIRectCorner) -> some View {
        clipShape(RoundedCorner(radius: radius, corners: corners))
    }
}

struct RoundedCorner: Shape {
    var radius: CGFloat = .infinity
    var corners: UIRectCorner = .allCorners
    
    func path(in rect: CGRect) -> Path {
        let path = UIBezierPath(
            roundedRect: rect,
            byRoundingCorners: corners,
            cornerRadii: CGSize(width: radius, height: radius)
        )
        return Path(path.cgPath)
    }
}

#Preview {
    ChatConversationView(conversation: ConversationsResponse.ConversationData(
        roomId: "1",
        room: Room.sample,
        otherUser: User.samples[1],
        lastMessage: Message.sample,
        unreadCount: 2
    ))
    .preferredColorScheme(.dark)
}




