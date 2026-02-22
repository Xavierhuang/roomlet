//
//  AvatarView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct AvatarView: View {
    let user: User?
    let size: CGFloat
    var showOnlineIndicator: Bool = false
    var isOnline: Bool = false
    var refreshTrigger: UUID? = nil // Optional refresh trigger to force image reload
    
    private var safeSize: CGFloat {
        let s = max(size, 1)
        return s.isNaN || s.isInfinite ? 44 : s
    }
    
    var body: some View {
        ZStack(alignment: .bottomTrailing) {
            if let avatarUrl = user?.avatarUrl, !avatarUrl.isEmpty, let url = URL(string: avatarUrl) {
                CachedAsyncImage(url: url) { image in
                    image
                        .resizable()
                        .aspectRatio(contentMode: .fill)
                } placeholder: {
                    placeholderView
                }
                .frame(width: safeSize, height: safeSize)
                .clipShape(Circle())
                .id("\(avatarUrl)-\(refreshTrigger?.uuidString ?? "")") // Force refresh when URL or trigger changes
            } else {
                placeholderView
            }
            
            if showOnlineIndicator && isOnline {
                Circle()
                    .fill(Color.green)
                    .frame(width: safeSize * 0.25, height: safeSize * 0.25)
                    .overlay(
                        Circle()
                            .stroke(Color.appBackground, lineWidth: 2)
                    )
            }
        }
    }
    
    private var placeholderView: some View {
        Circle()
            .fill(LinearGradient.purpleToPink)
            .frame(width: safeSize, height: safeSize)
            .overlay(
                Text(user?.initials ?? "U")
                    .font(.system(size: safeSize * 0.4, weight: .semibold))
                    .foregroundColor(.white)
            )
    }
}

#Preview {
    VStack(spacing: 20) {
        AvatarView(user: User.sample, size: 60)
        AvatarView(user: User.sample, size: 60, showOnlineIndicator: true, isOnline: true)
        AvatarView(user: nil, size: 60)
    }
    .padding()
    .background(Color.appBackground)
}








