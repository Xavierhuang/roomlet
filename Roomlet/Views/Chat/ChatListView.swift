//
//  ChatListView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct ChatListView: View {
    @EnvironmentObject var viewModel: ChatListViewModel
    @State private var searchText = ""
    
    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // Header
                headerView
                
                // Search bar
                searchBar
                
                // Conversations list
                ScrollView {
                    LazyVStack(spacing: 12) {
                        ForEach(filteredConversations) { conversation in
                            NavigationLink(destination: ChatConversationView(conversation: conversation)) {
                                ConversationRow(conversation: conversation)
                            }
                            .buttonStyle(PlainButtonStyle())
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 100)
                }
            }
            .background(Color.appBackground)
            .toolbar(.hidden, for: .navigationBar)
        }
        .task {
            await viewModel.fetchConversations()
        }
    }
    
    private var headerView: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Image(systemName: "message.fill")
                    .font(.title2)
                    .foregroundColor(.appPrimary)
                Text("Messages")
                    .font(.title2.weight(.bold))
                    .foregroundColor(.white)
            }
            
            Text("Chat with your matches")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 16)
        .padding(.top, 8)
        .padding(.bottom, 12)
    }
    
    private var searchBar: some View {
        HStack(spacing: 10) {
            Image(systemName: "magnifyingglass")
                .font(.body)
                .foregroundColor(.appMutedForeground)
            
            TextField("Search conversations...", text: $searchText)
                .font(.body)
                .foregroundColor(.white)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .background(Color.appMuted.opacity(0.5))
        .cornerRadius(12)
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
        .padding(.horizontal, 16)
        .padding(.bottom, 12)
    }
    
    private var filteredConversations: [ConversationsResponse.ConversationData] {
        if searchText.isEmpty {
            return viewModel.conversations
        }
        return viewModel.conversations.filter { conversation in
            conversation.otherUser?.name?.localizedCaseInsensitiveContains(searchText) ?? false
        }
    }
}

struct ConversationRow: View {
    let conversation: ConversationsResponse.ConversationData
    
    var body: some View {
        HStack(spacing: 12) {
            // Avatar with online indicator
            ZStack(alignment: .bottomTrailing) {
                AvatarView(user: conversation.otherUser, size: 56)
                
                // Online indicator (random for demo)
                if Bool.random() {
                    Circle()
                        .fill(Color.green)
                        .frame(width: 14, height: 14)
                        .overlay(
                            Circle()
                                .stroke(Color.appBackground, lineWidth: 2)
                        )
                }
            }
            
            // Content
            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Text(conversation.otherUser?.displayName ?? "User")
                        .font(.headline)
                        .foregroundColor(conversation.unreadCount > 0 ? .white : .white)
                    
                    Spacer()
                    
                    if let message = conversation.lastMessage {
                        Text(message.formattedTime)
                            .font(.caption)
                            .foregroundColor(.appMutedForeground)
                    }
                }
                
                HStack {
                    if let message = conversation.lastMessage {
                        Text(message.content)
                            .font(.subheadline)
                            .foregroundColor(conversation.unreadCount > 0 ? .white : .appMutedForeground)
                            .fontWeight(conversation.unreadCount > 0 ? .medium : .regular)
                            .lineLimit(1)
                    }
                    
                    Spacer()
                    
                    if conversation.unreadCount > 0 {
                        Text("\(conversation.unreadCount)")
                            .font(.caption.weight(.bold))
                            .foregroundColor(.white)
                            .frame(minWidth: 20, minHeight: 20)
                            .background(Color.appPrimary)
                            .clipShape(Circle())
                    }
                }
            }
        }
        .padding(16)
        .background(conversation.unreadCount > 0 ? Color.appPrimary.opacity(0.1) : Color.appCard)
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(conversation.unreadCount > 0 ? Color.appPrimary.opacity(0.3) : Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
}

#Preview {
    ChatListView()
        .preferredColorScheme(.dark)
}








