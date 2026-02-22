//
//  MatchView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct MatchView: View {
    @StateObject private var viewModel = MatchViewModel()
    @EnvironmentObject var apiService: APIService
    @State private var showLoginSheet = false
    
    var isAuthenticated: Bool {
        apiService.authToken != nil
    }
    
    var body: some View {
        NavigationStack {
            ZStack {
                VStack(spacing: 0) {
                    // Header
                    headerView
                    
                    // Match count
                    HStack(spacing: 6) {
                        Image(systemName: "sparkles")
                            .font(.caption)
                        Text("\(viewModel.newMatchCount) new matches today")
                            .font(.subheadline.weight(.medium))
                    }
                    .foregroundColor(.appPrimary)
                    .padding(.vertical, 12)
                    
                    // Card Stack
                    ZStack {
                        if viewModel.profiles.isEmpty {
                            emptyStateView
                        } else {
                            ForEach(viewModel.profiles.reversed()) { profile in
                                SwipeCard(
                                    profile: profile,
                                    isAuthenticated: isAuthenticated,
                                    onSwipe: { direction in
                                        if isAuthenticated {
                                            viewModel.swipe(profile: profile, direction: direction)
                                        } else {
                                            showLoginSheet = true
                                        }
                                    },
                                    onLoginRequired: {
                                        showLoginSheet = true
                                    }
                                )
                                .zIndex(profile.id == viewModel.topProfile?.id ? 1 : 0)
                            }
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .padding(.horizontal, 16)
                    .padding(.bottom, 100)
                    .allowsHitTesting(isAuthenticated)
                    .contentShape(Rectangle())
                    .blur(radius: isAuthenticated ? 0 : 5)
                    .opacity(isAuthenticated ? 1 : 0.5)
                }
                .background(Color.appBackground)
                
                // Login Overlay
                if !isAuthenticated {
                    loginOverlay
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .sheet(isPresented: $showLoginSheet) {
                LoginView()
            }
        }
    }
    
    private var headerView: some View {
        HStack {
            HStack(spacing: 8) {
                Image(systemName: "heart.fill")
                    .font(.title2)
                    .foregroundColor(.appPrimary)
                Text("Roommate Match")
                    .font(.title2.weight(.bold))
                    .foregroundColor(.white)
            }
            
            Spacer()
            
            Button(action: { viewModel.reset() }) {
                HStack(spacing: 4) {
                    Image(systemName: "arrow.counterclockwise")
                        .font(.subheadline)
                    Text("Reset")
                        .font(.subheadline.weight(.medium))
                }
                .foregroundColor(.white)
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(Color.appCard)
                .cornerRadius(20)
                .overlay(
                    RoundedRectangle(cornerRadius: 20)
                        .stroke(Color.appBorder, lineWidth: 1)
                )
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 8)
    }
    
    private var emptyStateView: some View {
        VStack(spacing: 20) {
            Image(systemName: "heart.circle")
                .font(.system(size: 60))
                .foregroundColor(.appMutedForeground)
            
            Text("No more profiles")
                .font(.title3.weight(.semibold))
                .foregroundColor(.white)
            
            Text("Check back later for new potential roommates")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
            
            Button(action: { viewModel.reset() }) {
                HStack(spacing: 6) {
                    Image(systemName: "arrow.counterclockwise")
                    Text("Start Over")
                }
                .primaryButtonStyle()
            }
            .frame(width: 160)
        }
        .padding()
    }
    
    private var loginOverlay: some View {
        VStack(spacing: 24) {
            Image(systemName: "lock.fill")
                .font(.system(size: 60))
                .foregroundColor(.appPrimary)
            
            Text("Sign In to Swipe")
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
            
            Text("Create an account or sign in to start matching with potential roommates")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 32)
            
            Button(action: { showLoginSheet = true }) {
                HStack(spacing: 8) {
                    Image(systemName: "person.fill")
                    Text("Sign In")
                }
                .font(.headline)
                .foregroundColor(.white)
                .frame(maxWidth: .infinity)
                .frame(height: 52)
                .background(LinearGradient.pinkGradient)
                .cornerRadius(26)
            }
            .padding(.horizontal, 32)
        }
        .padding(40)
        .background(Color.appCard)
        .cornerRadius(24)
        .overlay(
            RoundedRectangle(cornerRadius: 24)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
        .padding(.horizontal, 32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.appBackground.opacity(0.95))
    }
}

struct SwipeCard: View {
    let profile: RoommateProfile
    let isAuthenticated: Bool
    let onSwipe: (SwipeDirection) -> Void
    let onLoginRequired: () -> Void
    
    @State private var offset: CGSize = .zero
    @State private var rotation: Double = 0
    
    enum SwipeDirection {
        case left, right
    }
    
    var body: some View {
        VStack(spacing: 0) {
            // Photo area
            ZStack(alignment: .topTrailing) {
                Rectangle()
                    .fill(LinearGradient.purpleToPink.opacity(0.3))
                    .frame(height: 200)
                    .overlay(
                        Group {
                            if let photo = profile.photo, let url = URL(string: photo) {
                                AsyncImage(url: url) { image in
                                    image
                                        .resizable()
                                        .aspectRatio(contentMode: .fill)
                                } placeholder: {
                                    avatarPlaceholder
                                }
                            } else {
                                avatarPlaceholder
                            }
                        }
                    )
                    .clipped()
                
                // Verified badge
                if profile.isVerified {
                    HStack(spacing: 4) {
                        Image(systemName: "sparkles")
                            .font(.caption2)
                        Text("Verified")
                            .font(.caption.weight(.semibold))
                    }
                    .foregroundColor(.black)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color.appSecondary)
                    .cornerRadius(20)
                    .padding(12)
                }
            }
            
            // Profile Info
            VStack(alignment: .leading, spacing: 12) {
                // Name and age
                Text("\(profile.user.displayName), \(profile.age)")
                    .font(.title2.weight(.bold))
                    .foregroundColor(.white)
                
                // Bio
                Text(profile.bio)
                    .font(.subheadline)
                    .foregroundColor(.appMutedForeground)
                    .lineLimit(2)
                
                // Tags
                FlowLayout(spacing: 8) {
                    ForEach(profile.tags) { tag in
                        ProfileTagView(tag: tag)
                    }
                }
                
                // Budget and move-in
                HStack(spacing: 16) {
                    HStack(spacing: 4) {
                        Image(systemName: "dollarsign.circle")
                            .font(.subheadline)
                        Text(profile.budget.formatted)
                            .font(.subheadline)
                    }
                    .foregroundColor(.appMutedForeground)
                    
                    HStack(spacing: 4) {
                        Image(systemName: "calendar")
                            .font(.subheadline)
                        Text(profile.moveInDate)
                            .font(.subheadline)
                    }
                    .foregroundColor(.appMutedForeground)
                }
                
                // Social links
                HStack(spacing: 12) {
                    if profile.socialLinks.instagram {
                        Image(systemName: "camera.circle")
                            .font(.title3)
                            .foregroundColor(.appMutedForeground)
                    }
                    if profile.socialLinks.spotify {
                        Image(systemName: "music.note.list")
                            .font(.title3)
                            .foregroundColor(.appMutedForeground)
                    }
                }
            }
            .padding(20)
            
            Spacer()
            
            // Action buttons
            HStack(spacing: 24) {
                Button(action: { swipe(.left) }) {
                    Image(systemName: "xmark")
                        .font(.title.weight(.semibold))
                        .foregroundColor(.red)
                        .frame(width: 64, height: 64)
                        .background(Color.appCard)
                        .clipShape(Circle())
                        .overlay(
                            Circle()
                                .stroke(Color.red.opacity(0.5), lineWidth: 2)
                        )
                }
                .buttonStyle(PlainButtonStyle())
                
                Button(action: { swipe(.right) }) {
                    Image(systemName: "heart.fill")
                        .font(.title.weight(.semibold))
                        .foregroundColor(.white)
                        .frame(width: 64, height: 64)
                        .background(LinearGradient.pinkGradient)
                        .clipShape(Circle())
                }
                .buttonStyle(PlainButtonStyle())
            }
            .padding(.bottom, 24)
        }
        .background(Color.appCard)
        .cornerRadius(20)
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
        .offset(offset)
        .rotationEffect(.degrees(rotation))
        .gesture(
            DragGesture(minimumDistance: 10)
                .onChanged { gesture in
                    if isAuthenticated {
                        // Validate translation values before using
                        let translation = gesture.translation
                        let safeWidth = translation.width.isNaN || translation.width.isInfinite ? 0 : translation.width
                        let safeHeight = translation.height.isNaN || translation.height.isInfinite ? 0 : translation.height
                        offset = CGSize(width: safeWidth, height: safeHeight)
                        
                        let rotationValue = Double(safeWidth / 20)
                        rotation = rotationValue.isNaN || rotationValue.isInfinite ? 0 : rotationValue
                    }
                }
                .onEnded { gesture in
                    if !isAuthenticated {
                        onLoginRequired()
                        return
                    }
                    
                    if abs(gesture.translation.width) > 100 {
                        let direction: SwipeDirection = gesture.translation.width > 0 ? .right : .left
                        withAnimation(.easeOut(duration: 0.3)) {
                            offset = CGSize(
                                width: direction == .right ? 500 : -500,
                                height: 0
                            )
                        }
                        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                            onSwipe(direction)
                        }
                    } else {
                        withAnimation(.spring()) {
                            offset = .zero
                            rotation = 0
                        }
                    }
                }
        )
        .onTapGesture {
            if !isAuthenticated {
                onLoginRequired()
            }
        }
        .allowsHitTesting(true)
    }
    
    private var avatarPlaceholder: some View {
        Text(profile.user.initials)
            .font(.system(size: 60, weight: .bold))
            .foregroundColor(.white)
    }
    
    private func swipe(_ direction: SwipeDirection) {
        if !isAuthenticated {
            onLoginRequired()
            return
        }
        
        withAnimation(.easeOut(duration: 0.3)) {
            offset = CGSize(
                width: direction == .right ? 500 : -500,
                height: 0
            )
            rotation = direction == .right ? 20 : -20
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
            onSwipe(direction)
        }
    }
}

struct ProfileTagView: View {
    let tag: ProfileTag
    
    var tagColor: Color {
        switch tag.color {
        case .pink: return .tagPink
        case .green: return .tagGreen
        case .amber: return .tagAmber
        case .purple: return .tagPurple
        case .coral: return .tagCoral
        }
    }
    
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: tag.icon)
                .font(.caption)
            Text(tag.label)
                .font(.subheadline.weight(.medium))
        }
        .foregroundColor(tagColor)
        .padding(.horizontal, 12)
        .padding(.vertical, 6)
        .background(tagColor.opacity(0.2))
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(tagColor.opacity(0.3), lineWidth: 1)
        )
    }
}

// Flow Layout for tags
struct FlowLayout: Layout {
    var spacing: CGFloat = 8
    
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = max(proposal.width ?? 0, 0)
        guard !width.isNaN && !width.isInfinite else {
            return .zero
        }
        let result = FlowResult(in: width, subviews: subviews, spacing: spacing)
        return result.size
    }
    
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let width = max(bounds.width, 0)
        guard !width.isNaN && !width.isInfinite else {
            return
        }
        let result = FlowResult(in: width, subviews: subviews, spacing: spacing)
        for (index, subview) in subviews.enumerated() {
            let pos = result.positions[index]
            guard !pos.x.isNaN && !pos.y.isNaN && !pos.x.isInfinite && !pos.y.isInfinite else {
                continue
            }
            subview.place(at: CGPoint(x: bounds.minX + pos.x,
                                       y: bounds.minY + pos.y),
                          proposal: .unspecified)
        }
    }
    
    struct FlowResult {
        var size: CGSize = .zero
        var positions: [CGPoint] = []
        
        init(in width: CGFloat, subviews: Subviews, spacing: CGFloat) {
            var x: CGFloat = 0
            var y: CGFloat = 0
            var rowHeight: CGFloat = 0
            
            let safeWidth = max(width, 0)
            let safeSpacing = max(spacing, 0)
            
            for subview in subviews {
                let size = subview.sizeThatFits(.unspecified)
                let safeSizeWidth = max(size.width, 0)
                let safeSizeHeight = max(size.height, 0)
                
                if x + safeSizeWidth > safeWidth && x > 0 {
                    x = 0
                    y += rowHeight + safeSpacing
                    rowHeight = 0
                }
                
                positions.append(CGPoint(x: x, y: y))
                rowHeight = max(rowHeight, safeSizeHeight)
                x += safeSizeWidth + safeSpacing
            }
            
            let finalHeight = max(y + rowHeight, 0)
            self.size = CGSize(width: safeWidth, height: finalHeight)
        }
    }
}

#Preview {
    MatchView()
        .preferredColorScheme(.dark)
}




