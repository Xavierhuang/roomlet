//
//  ProfileView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct ProfileView: View {
    @StateObject private var viewModel = ProfileViewModel()
    @EnvironmentObject var apiService: APIService
    @State private var showEditPreferences = false
    @State private var showVerificationView = false
    @State private var showVerificationAlert = false
    @State private var verificationMessage = ""
    @State private var isSubmittingVerification = false
    
    var body: some View {
        NavigationStack {
            if apiService.authToken == nil || viewModel.user == nil {
                // Show sign-in screen when not authenticated
                signInView
            } else {
                // Show profile when authenticated
                ScrollView {
                        VStack(spacing: 20) {
                            // Profile Card
                            profileCard
                            
                            // Preferences Section
                            preferencesSection
                            
                            // Quick Actions
                            quickActionsSection
                            
                            // Verification CTA
                            if !viewModel.isVerified {
                                verificationCTA
                            }
                            
                            // Sign Out button
                            Button(action: { viewModel.signOut() }) {
                                HStack(spacing: 8) {
                                    Image(systemName: "rectangle.portrait.and.arrow.right")
                                    Text("Sign Out")
                                }
                                .font(.headline)
                                .foregroundColor(.red)
                                .frame(maxWidth: .infinity)
                                .frame(height: 52)
                                .background(Color.appCard)
                                .cornerRadius(12)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12)
                                        .stroke(Color.red.opacity(0.3), lineWidth: 1)
                                )
                            }
                            
                            Spacer(minLength: 100)
                        }
                        .padding(.horizontal, 16)
                        .padding(.top, 8)
                    }
                    .background(Color.appBackground)
            }
        }
        .alert("Verification", isPresented: $showVerificationAlert) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(verificationMessage)
        }
        .sheet(isPresented: $showEditPreferences) {
            EditPreferencesView(viewModel: viewModel)
        }
        .sheet(isPresented: $showVerificationView) {
            VerificationView()
                .environmentObject(apiService)
        }
        .onChange(of: apiService.authToken) { _, newToken in
            // Refresh profile when auth token changes (user signs in/out)
            if newToken != nil {
                Task {
                    await viewModel.fetchProfile()
                }
            } else {
                viewModel.signOut()
            }
        }
        .task {
            // Fetch profile on initial load if authenticated
            if apiService.authToken != nil {
                await viewModel.fetchProfile()
            }
        }
        .onAppear {
            // Refresh when view appears (especially after returning from EditProfileView)
            // But only if profile was recently updated (within last 10 seconds) or if we don't have data
            if apiService.authToken != nil {
                Task {
                    if let lastUpdated = viewModel.profileLastUpdated,
                       Date().timeIntervalSince(lastUpdated) < 10.0 {
                        // Profile was recently updated, refresh to get latest data
                        await viewModel.fetchProfile()
                    } else if viewModel.user == nil {
                        // No user data, fetch it
                        await viewModel.fetchProfile()
                    }
                    // Otherwise, skip fetch to avoid rate limiting
                }
            }
        }
        .refreshable {
            // Pull to refresh
            if apiService.authToken != nil {
                await viewModel.fetchProfile()
            }
        }
        .toolbar {
            ToolbarItem(placement: .navigationBarLeading) {
                HStack(spacing: 8) {
                    Image(systemName: "sparkles")
                        .font(.title2)
                        .foregroundColor(.appPrimary)
                    Text("Profile")
                        .font(.title2.weight(.bold))
                        .foregroundColor(.white)
                }
            }
            
            ToolbarItem(placement: .navigationBarTrailing) {
                NavigationLink(destination: SettingsView()) {
                    Image(systemName: "gearshape")
                        .font(.body)
                        .foregroundColor(.white)
                }
            }
        }
    }
    
    // MARK: - Profile Card
    
    private var profileCard: some View {
        VStack(spacing: 16) {
            // Avatar and info
            HStack(alignment: .top, spacing: 16) {
                ZStack(alignment: .bottomTrailing) {
                    AvatarView(user: viewModel.user, size: 80, refreshTrigger: viewModel.avatarRefreshTrigger)
                    
                    NavigationLink(destination: EditProfileView(viewModel: viewModel)) {
                        Image(systemName: "pencil")
                            .font(.caption)
                            .foregroundColor(.white)
                            .frame(width: 28, height: 28)
                            .background(Color.appPrimary)
                            .clipShape(Circle())
                    }
                }
                
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 8) {
                        Text("\(viewModel.user?.displayName ?? "User"), \(viewModel.age ?? 25)")
                            .font(.title3.weight(.bold))
                            .foregroundColor(.white)
                        
                        if viewModel.isVerified {
                            HStack(spacing: 2) {
                                Image(systemName: "checkmark.shield.fill")
                                    .font(.caption2)
                                Text("Verified")
                                    .font(.caption.weight(.semibold))
                            }
                            .foregroundColor(.appSecondary)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(Color.appSecondary.opacity(0.2))
                            .cornerRadius(12)
                        }
                    }
                    
                    Text(viewModel.user?.bio ?? "Creative director looking for my NYC soulmate (apartment edition)")
                        .font(.subheadline)
                        .foregroundColor(.appMutedForeground)
                        .lineLimit(2)
                }
            }
            
            // Tags
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(viewModel.tags, id: \.0) { tag in
                        TagView(label: tag.0, icon: tag.1, color: tag.2)
                    }
                }
            }
            
            // Stats
            HStack(spacing: 0) {
                StatItem(value: "\(viewModel.matchCount)", label: "Matches")
                
                Divider()
                    .frame(height: 40)
                    .background(Color.appBorder)
                
                StatItem(value: "\(viewModel.savedCount)", label: "Saved")
            }
            .padding(.top, 8)
        }
        .padding(20)
        .background(Color.appCard)
        .cornerRadius(20)
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
    
    // MARK: - Preferences Section
    
    private var preferencesSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("PREFERENCES")
                .font(.caption.weight(.semibold))
                .foregroundColor(.appMutedForeground)
                .tracking(1)
            
            VStack(spacing: 0) {
                Button(action: { showEditPreferences = true }) {
                    PreferenceRow(
                        icon: "dollarsign.circle.fill",
                        iconColor: .tagAmber,
                        title: "Budget",
                        value: viewModel.budgetRangeDisplay
                    )
                }
                .buttonStyle(PlainButtonStyle())
                
                Divider()
                    .background(Color.appBorder.opacity(0.5))
                
                Button(action: { showEditPreferences = true }) {
                    PreferenceRow(
                        icon: "mappin.circle.fill",
                        iconColor: .tagGreen,
                        title: "Neighborhoods",
                        value: viewModel.neighborhoods
                    )
                }
                .buttonStyle(PlainButtonStyle())
                
                Divider()
                    .background(Color.appBorder.opacity(0.5))
                
                Button(action: { showEditPreferences = true }) {
                    PreferenceRow(
                        icon: "calendar.circle.fill",
                        iconColor: .tagPink,
                        title: "Move-in",
                        value: viewModel.moveInDate
                    )
                }
                .buttonStyle(PlainButtonStyle())
            }
            .background(Color.appCard)
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
    }
    
    // MARK: - Quick Actions
    
    private var quickActionsSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("QUICK ACTIONS")
                .font(.caption.weight(.semibold))
                .foregroundColor(.appMutedForeground)
                .tracking(1)
            
            VStack(spacing: 0) {
                NavigationLink(destination: MyMatchesView()) {
                    QuickActionRow(
                        icon: "heart.fill",
                        iconColor: .tagPink,
                        title: "My Matches",
                        subtitle: "View your roommate matches"
                    )
                }
                .buttonStyle(PlainButtonStyle())
                
                Divider()
                    .background(Color.appBorder.opacity(0.5))
                
                NavigationLink(destination: SavedRoomsView()) {
                    QuickActionRow(
                        icon: "bookmark.fill",
                        iconColor: .tagPurple,
                        title: "Saved Rooms",
                        subtitle: "Rooms you've bookmarked"
                    )
                }
                .buttonStyle(PlainButtonStyle())
                
                Divider()
                    .background(Color.appBorder.opacity(0.5))
                
                NavigationLink(destination: WhoViewedMeView()) {
                    QuickActionRow(
                        icon: "eye.fill",
                        iconColor: .blue,
                        title: "Who Viewed Me",
                        subtitle: "See who's interested"
                    )
                }
                .buttonStyle(PlainButtonStyle())
                
                Divider()
                    .background(Color.appBorder.opacity(0.5))
                
                NavigationLink(destination: MyListingsView()) {
                    QuickActionRow(
                        icon: "house.fill",
                        iconColor: .tagGreen,
                        title: "My Listings",
                        subtitle: "Manage your room listings"
                    )
                }
                .buttonStyle(PlainButtonStyle())
            }
            .background(Color.appCard)
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
    }
    
    // MARK: - Sign In View
    
    private var signInView: some View {
        VStack(spacing: 32) {
            Spacer()
            
            // Icon
            Image(systemName: "person.circle.fill")
                .font(.system(size: 80))
                .foregroundColor(.appPrimary)
            
            // Title
            VStack(spacing: 8) {
                Text("Welcome to Roomlet")
                    .font(.title.weight(.bold))
                    .foregroundColor(.white)
                
                Text("Sign in to view your profile, matches, and saved rooms")
                    .font(.subheadline)
                    .foregroundColor(.appMutedForeground)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 32)
            }
            
            Spacer()
            
            // Sign In Button
            NavigationLink(destination: LoginView()) {
                HStack(spacing: 12) {
                    Image(systemName: "person.circle")
                    Text("Sign In")
                }
                .font(.headline)
                .foregroundColor(.white)
                .frame(maxWidth: .infinity)
                .frame(height: 56)
                .background(LinearGradient.pinkGradient)
                .cornerRadius(28)
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 100)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.appBackground)
    }
    
    // MARK: - Verification CTA
    
    private var verificationCTA: some View {
        HStack(spacing: 16) {
            Image(systemName: "checkmark.shield.fill")
                .font(.title2)
                .foregroundColor(.appPrimary)
                .frame(width: 48, height: 48)
                .background(Color.appPrimary.opacity(0.2))
                .cornerRadius(12)
            
            VStack(alignment: .leading, spacing: 2) {
                Text("Get Verified")
                    .font(.headline)
                    .foregroundColor(.white)
                Text("Boost your profile visibility")
                    .font(.subheadline)
                    .foregroundColor(.appMutedForeground)
            }
            
            Spacer()
            
            Button(action: {
                showVerificationView = true
            }) {
                if isSubmittingVerification {
                    ProgressView()
                        .progressViewStyle(CircularProgressViewStyle(tint: .white))
                        .frame(width: 20, height: 20)
                } else {
                    Text("Verify")
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(.white)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 8)
            .background(LinearGradient.pinkGradient)
            .cornerRadius(16)
            .disabled(isSubmittingVerification)
        }
        .padding(16)
        .background(Color.appPrimary.opacity(0.1))
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(Color.appPrimary.opacity(0.3), lineWidth: 1)
        )
    }
    
    // MARK: - Verification
    
    private func submitVerification() async {
        guard apiService.authToken != nil else {
            verificationMessage = "Please sign in to submit verification"
            showVerificationAlert = true
            return
        }
        
        isSubmittingVerification = true
        
        do {
            let response = try await apiService.submitVerification()
            verificationMessage = response.message
            showVerificationAlert = true
            // Refresh user data to update verification status
            try? await viewModel.fetchUser()
        } catch {
            if let apiError = error as? APIError {
                verificationMessage = apiError.localizedDescription
            } else {
                verificationMessage = "Failed to submit verification. Please try again later."
            }
            showVerificationAlert = true
        }
        
        isSubmittingVerification = false
    }
}

// MARK: - Supporting Views

struct StatItem: View {
    let value: String
    let label: String
    
    var body: some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
            Text(label)
                .font(.caption)
                .foregroundColor(.appMutedForeground)
        }
        .frame(maxWidth: .infinity)
    }
}

struct PreferenceRow: View {
    let icon: String
    let iconColor: Color
    let title: String
    let value: String
    
    var body: some View {
        HStack(spacing: 16) {
            Image(systemName: icon)
                .font(.title2)
                .foregroundColor(iconColor)
                .frame(width: 48, height: 48)
                .background(iconColor.opacity(0.2))
                .cornerRadius(12)
            
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.headline)
                    .foregroundColor(.white)
                Text(value)
                    .font(.subheadline)
                    .foregroundColor(.appMutedForeground)
            }
            
            Spacer()
            
            Image(systemName: "chevron.right")
                .font(.caption)
                .foregroundColor(.appMutedForeground)
        }
        .padding(16)
    }
}

struct QuickActionRow: View {
    let icon: String
    let iconColor: Color
    let title: String
    let subtitle: String
    
    var body: some View {
        HStack(spacing: 16) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundColor(iconColor)
                .frame(width: 44, height: 44)
                .background(iconColor.opacity(0.2))
                .cornerRadius(10)
            
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.headline)
                    .foregroundColor(.white)
                Text(subtitle)
                    .font(.caption)
                    .foregroundColor(.appMutedForeground)
            }
            
            Spacer()
            
            Image(systemName: "chevron.right")
                .font(.caption)
                .foregroundColor(.appMutedForeground)
        }
        .padding(16)
    }
}

struct SettingsView: View {
    @StateObject private var viewModel = ProfileViewModel()
    @State private var showDeleteAccount = false
    
    var body: some View {
        List {
            Section("Profile") {
                NavigationLink(destination: EditProfileView(viewModel: viewModel)) {
                    HStack {
                        Image(systemName: "person.circle")
                        Text("Edit Profile")
                    }
                }
            }
            
            Section("Legal") {
                Link(destination: URL(string: "https://roomlet.app/terms")!) {
                    HStack {
                        Image(systemName: "doc.text")
                        Text("Terms of Service")
                    }
                }
                
                Link(destination: URL(string: "https://roomlet.app/privacy")!) {
                    HStack {
                        Image(systemName: "hand.raised")
                        Text("Privacy Policy")
                    }
                }
                
                Link(destination: URL(string: "https://roomlet.app/cookie")!) {
                    HStack {
                        Image(systemName: "cookie")
                        Text("Cookie Policy")
                    }
                }
            }
            
            Section("Account") {
                Button(action: { viewModel.signOut() }) {
                    HStack {
                        Image(systemName: "rectangle.portrait.and.arrow.right")
                            .foregroundColor(.red)
                        Text("Sign Out")
                            .foregroundColor(.red)
                    }
                }
                
                Button(action: { showDeleteAccount = true }) {
                    HStack {
                        Image(systemName: "trash")
                            .foregroundColor(.red)
                        Text("Delete Account")
                            .foregroundColor(.red)
                    }
                }
            }
        }
        .navigationTitle("Settings")
        .sheet(isPresented: $showDeleteAccount) {
            DeleteAccountView()
        }
    }
}

#Preview {
    ProfileView()
        .preferredColorScheme(.dark)
}




