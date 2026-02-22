//
//  MainTabView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct MainTabView: View {
    @State private var selectedTab = 0
    @StateObject private var chatListViewModel = ChatListViewModel()
    
    var body: some View {
        ZStack(alignment: .bottom) {
            TabView(selection: $selectedTab) {
                FeedView()
                    .tag(0)
                
                MatchView()
                    .tag(1)
                
                ChatListView()
                    .environmentObject(chatListViewModel)
                    .tag(2)
                
                ProfileView()
                    .tag(3)
            }
            
            // Custom Tab Bar
            customTabBar
        }
        .ignoresSafeArea(.keyboard)
        .task {
            await chatListViewModel.fetchConversations()
        }
        .onChange(of: selectedTab) { _, newValue in
            // Refresh conversations when switching to Chat tab
            if newValue == 2 {
                Task {
                    await chatListViewModel.fetchConversations()
                }
            }
        }
    }
    
    private var customTabBar: some View {
        HStack(spacing: 0) {
            TabBarItem(
                icon: "house.fill",
                label: "Feed",
                isSelected: selectedTab == 0
            ) {
                selectedTab = 0
            }
            
            TabBarItem(
                icon: "heart.fill",
                label: "Match",
                isSelected: selectedTab == 1
            ) {
                selectedTab = 1
            }
            
            TabBarItem(
                icon: "message.fill",
                label: "Chat",
                isSelected: selectedTab == 2,
                badgeCount: chatListViewModel.conversations.reduce(0) { $0 + $1.unreadCount }
            ) {
                selectedTab = 2
            }
            
            TabBarItem(
                icon: "sparkles",
                label: "Profile",
                isSelected: selectedTab == 3
            ) {
                selectedTab = 3
            }
        }
        .padding(.horizontal, 8)
        .padding(.top, 12)
        .padding(.bottom, 28)
        .background(
            Color.appBackground
                .opacity(0.95)
                .blur(radius: 0)
        )
        .overlay(
            Rectangle()
                .frame(height: 0.5)
                .foregroundColor(Color.appBorder.opacity(0.5)),
            alignment: .top
        )
    }
}

struct TabBarItem: View {
    let icon: String
    let label: String
    let isSelected: Bool
    var badgeCount: Int = 0
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            VStack(spacing: 4) {
                ZStack(alignment: .topTrailing) {
                    Image(systemName: icon)
                        .font(.system(size: 22))
                        .foregroundColor(isSelected ? .appPrimary : .appMutedForeground)
                    
                    if badgeCount > 0 {
                        Text("\(badgeCount)")
                            .font(.caption2.weight(.bold))
                            .foregroundColor(.white)
                            .frame(minWidth: 16, minHeight: 16)
                            .background(Color.appPrimary)
                            .clipShape(Circle())
                            .offset(x: 8, y: -4)
                    }
                }
                
                Text(label)
                    .font(.caption2.weight(.medium))
                    .foregroundColor(isSelected ? .appPrimary : .appMutedForeground)
                
                // Active indicator
                Circle()
                    .fill(isSelected ? Color.appPrimary : Color.clear)
                    .frame(width: 4, height: 4)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 4)
            .background(
                isSelected ?
                    Color.appPrimary.opacity(0.1)
                        .cornerRadius(12)
                : Color.clear
                    .cornerRadius(12)
            )
            .padding(.horizontal, 4)
        }
    }
}

#Preview {
    MainTabView()
        .preferredColorScheme(.dark)
}





