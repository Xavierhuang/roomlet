//
//  RoomDetailView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct RoomDetailView: View {
    let room: Room
    @Environment(\.dismiss) private var dismiss
    @State private var isSaved = false
    @State private var currentImageIndex = 0
    @State private var showCallAlert = false
    @State private var isSaving = false
    @State private var showReportUser = false
    @State private var showBlockUser = false
    @State private var isBlocked = false
    @State private var showUnblockAlert = false
    @State private var showSaveError = false
    @State private var saveErrorMessage = ""
    @State private var showMessageError = false
    @State private var messageErrorMessage = ""
    @State private var selectedConversation: ConversationsResponse.ConversationData?
    @State private var navigateToChat = false
    private let apiService = APIService.shared
    
    var body: some View {
        ZStack(alignment: .bottom) {
            ScrollView {
                VStack(spacing: 0) {
                    // Image Gallery
                    imageGallery
                    
                    // Content
                    VStack(alignment: .leading, spacing: 20) {
                        // Title and Price
                        titleSection
                        
                        // Quick Info
                        quickInfoSection
                        
                        // Features
                        featuresSection
                        
                        // Description
                        descriptionSection
                        
                        // Amenities
                        if let amenities = room.amenities, !amenities.isEmpty {
                            amenitiesSection(amenities)
                        }
                        
                        // Owner
                        if let owner = room.owner {
                            ownerSection(owner)
                        }
                        
                        Spacer(minLength: 200)
                    }
                    .padding(16)
                }
            }
            .background(Color.appBackground)
            
            // Bottom Action Bar
            bottomActionBar
        }
        .navigationBarHidden(true)
        .overlay(alignment: .top) {
            headerOverlay
        }
        .sheet(isPresented: $showReportUser) {
            if let owner = room.owner {
                ReportUserView(user: owner)
            }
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
        .alert("Error", isPresented: $showSaveError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(saveErrorMessage)
        }
        .alert("Error", isPresented: $showMessageError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(messageErrorMessage)
        }
        .navigationDestination(isPresented: $navigateToChat) {
            if let conversation = selectedConversation {
                ChatConversationView(conversation: conversation)
            }
        }
        .task {
            await checkIfSaved()
            await recordProfileView()
            await checkBlockStatus()
        }
    }
    
    // MARK: - Header Overlay
    
    private var headerOverlay: some View {
        HStack {
            Button(action: { dismiss() }) {
                Image(systemName: "arrow.left")
                    .font(.body.weight(.semibold))
                    .foregroundColor(.white)
                    .frame(width: 40, height: 40)
                    .background(Color.black.opacity(0.5))
                    .clipShape(Circle())
            }
            
            Spacer()
            
            HStack(spacing: 8) {
                Button(action: { shareRoom() }) {
                    Image(systemName: "square.and.arrow.up")
                        .font(.body.weight(.semibold))
                        .foregroundColor(.white)
                        .frame(width: 40, height: 40)
                        .background(Color.black.opacity(0.5))
                        .clipShape(Circle())
                }
                
                Button(action: {
                    Task {
                        await toggleSave()
                    }
                }) {
                    Image(systemName: isSaved ? "bookmark.fill" : "bookmark")
                        .font(.body.weight(.semibold))
                        .foregroundColor(isSaved ? .appPrimary : .white)
                        .frame(width: 40, height: 40)
                        .background(isSaved ? Color.appPrimary.opacity(0.3) : Color.black.opacity(0.5))
                        .clipShape(Circle())
                }
                .disabled(isSaving)
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 50)
    }
    
    // MARK: - Image Gallery
    
    private var imageGallery: some View {
        ZStack(alignment: .bottomTrailing) {
            let images = room.images ?? []
            
            TabView(selection: $currentImageIndex) {
                if images.isEmpty {
                    Rectangle()
                        .fill(LinearGradient.cardGradient)
                        .overlay(
                            Image(systemName: "house.fill")
                                .font(.system(size: 60))
                                .foregroundColor(.appMutedForeground)
                        )
                        .tag(0)
                } else {
                    ForEach(Array(images.enumerated()), id: \.offset) { index, imageName in
                        Group {
                            if !imageName.hasPrefix("http") {
                                // Local asset from Assets.xcassets
                                Image(imageName)
                                    .resizable()
                                    .aspectRatio(contentMode: .fill)
                            } else if let url = URL(string: imageName) {
                                // Remote URL
                                AsyncImage(url: url) { phase in
                                    switch phase {
                                    case .success(let image):
                                        image
                                            .resizable()
                                            .aspectRatio(contentMode: .fill)
                                    default:
                                        Rectangle()
                                            .fill(Color.appMuted)
                                            .overlay(
                                                Image(systemName: "house.fill")
                                                    .font(.system(size: 60))
                                                    .foregroundColor(.appMutedForeground)
                                            )
                                    }
                                }
                            } else {
                                // Fallback
                                Rectangle()
                                    .fill(LinearGradient.cardGradient)
                                    .overlay(
                                        Image(systemName: "house.fill")
                                            .font(.system(size: 60))
                                            .foregroundColor(.appMutedForeground)
                                    )
                            }
                        }
                        .tag(index)
                    }
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .frame(height: 300)
            
            // Image counter
            Text("\(currentImageIndex + 1) / \(max(1, room.images?.count ?? 1))")
                .font(.caption)
                .foregroundColor(.white)
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(Color.black.opacity(0.5))
                .cornerRadius(12)
                .padding(16)
        }
    }
    
    // MARK: - Title Section
    
    private var titleSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .top) {
                Text(room.title)
                    .font(.title2.weight(.bold))
                    .foregroundColor(.white)
                
                Spacer()
                
                if room.owner?.isVerified == true {
                    HStack(spacing: 4) {
                        Image(systemName: "sparkles")
                            .font(.caption2)
                        Text("Verified")
                            .font(.caption.weight(.semibold))
                    }
                    .foregroundColor(.black)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(Color.appSecondary)
                    .cornerRadius(12)
                }
            }
            
            HStack(spacing: 4) {
                Image(systemName: "mappin")
                    .font(.subheadline)
                    .foregroundColor(.appPrimary)
                Text(room.address ?? room.locationString)
                    .font(.subheadline)
                    .foregroundColor(.appMutedForeground)
            }
            
            HStack(alignment: .firstTextBaseline, spacing: 2) {
                Text(room.formattedPrice)
                    .font(.title.weight(.bold))
                    .foregroundColor(.appPrimary)
                Text("/mo")
                    .font(.headline)
                    .foregroundColor(.appMutedForeground)
            }
        }
    }
    
    // MARK: - Quick Info
    
    private var quickInfoSection: some View {
        HStack(spacing: 12) {
            QuickInfoCard(icon: "bed.double.fill", value: formatBedrooms(room.bedrooms), label: "Beds")
            QuickInfoCard(icon: "shower.fill", value: formatBathrooms(room.bathrooms), label: "Baths")
            QuickInfoCard(icon: "square.fill", value: formatSquareFeet(room.squareFeet), label: "Sq Ft")
            QuickInfoCard(icon: "calendar", value: room.leaseDuration ?? "Flex", label: "Lease")
        }
    }
    
    private func formatBedrooms(_ value: Int) -> String {
        guard value >= 0 else { return "-" }
        return "\(value)"
    }
    
    private func formatBathrooms(_ value: Double) -> String {
        guard !value.isNaN && !value.isInfinite && value >= 0 else { return "-" }
        // Format to show .5 if needed, otherwise whole number
        if value.truncatingRemainder(dividingBy: 1) == 0 {
            return "\(Int(value))"
        } else {
            return String(format: "%.1f", value)
        }
    }
    
    private func formatSquareFeet(_ value: Int?) -> String {
        guard let value = value, value >= 0 else { return "-" }
        return "\(value)"
    }
    
    // MARK: - Features
    
    private var featuresSection: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                if room.furnished {
                    FeatureTag(label: "Furnished", icon: "checkmark", color: .tagGreen)
                }
                if room.utilitiesIncluded {
                    FeatureTag(label: "Utilities Included", icon: "checkmark", color: .tagAmber)
                }
                if room.petFriendly {
                    FeatureTag(label: "Pet Friendly", icon: "pawprint.fill", color: .tagPink)
                }
            }
        }
    }
    
    // MARK: - Description
    
    private var descriptionSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("About this place")
                .font(.headline)
                .foregroundColor(.white)
            
            Text(room.description)
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .lineSpacing(4)
        }
        .padding(16)
        .background(Color.appCard)
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
    
    // MARK: - Amenities
    
    private func amenitiesSection(_ amenities: [String]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Amenities")
                .font(.headline)
                .foregroundColor(.white)
            
            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                ForEach(amenities, id: \.self) { amenity in
                    HStack(spacing: 10) {
                        Image(systemName: amenityIcon(for: amenity))
                            .font(.body)
                            .foregroundColor(.appPrimary)
                            .frame(width: 32, height: 32)
                            .background(Color.appPrimary.opacity(0.1))
                            .cornerRadius(8)
                        
                        Text(amenity)
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                        
                        Spacer()
                    }
                }
            }
        }
        .padding(16)
        .background(Color.appCard)
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
    
    // MARK: - Owner Section
    
    private func ownerSection(_ owner: User) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Listed by")
                    .font(.headline)
                    .foregroundColor(.white)
                
                Spacer()
                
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
                        .foregroundColor(.appMutedForeground)
                        .frame(width: 32, height: 32)
                        .background(Color.appMuted.opacity(0.2))
                        .clipShape(Circle())
                }
            }
            
            HStack(spacing: 12) {
                AvatarView(user: owner, size: 56)
                
                VStack(alignment: .leading, spacing: 4) {
                    HStack(spacing: 6) {
                        Text(owner.displayName)
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        if owner.isVerified {
                            Image(systemName: "checkmark.shield.fill")
                                .font(.caption)
                                .foregroundColor(.appSecondary)
                        }
                    }
                    
                    if let rating = owner.rating, let count = owner.ratingCount {
                        HStack(spacing: 4) {
                            Image(systemName: "star.fill")
                                .font(.caption)
                                .foregroundColor(.yellow)
                            Text(String(format: "%.1f", rating))
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            Text("(\(count) reviews)")
                                .font(.caption)
                                .foregroundColor(.appMutedForeground)
                        }
                    }
                }
                
                Spacer()
            }
        }
        .padding(16)
        .background(Color.appCard)
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
    
    // MARK: - Bottom Action Bar
    
    private var bottomActionBar: some View {
        VStack(spacing: 12) {
            HStack(spacing: 12) {
                Button(action: {
                    Task {
                        await openMessage()
                    }
                }) {
                    HStack(spacing: 6) {
                        Image(systemName: "message.fill")
                        Text("Message")
                    }
                    .font(.headline)
                    .foregroundColor(.appPrimary)
                    .frame(maxWidth: .infinity)
                    .frame(height: 52)
                    .background(Color.appCard)
                    .cornerRadius(26)
                    .overlay(
                        RoundedRectangle(cornerRadius: 26)
                            .stroke(Color.appPrimary.opacity(0.5), lineWidth: 1)
                    )
                }
                
                Button(action: { makePhoneCall() }) {
                    Image(systemName: "phone.fill")
                        .font(.headline)
                        .foregroundColor(.white)
                        .frame(width: 52, height: 52)
                        .background(LinearGradient.pinkGradient)
                        .cornerRadius(26)
                }
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 16)
        .padding(.bottom, 100)
        .background(
            Color.appBackground
                .opacity(0.95)
                .blur(radius: 10)
        )
        .alert("Call Owner", isPresented: $showCallAlert) {
            if let phoneNumber = room.owner?.phone, !phoneNumber.isEmpty {
                Button("Call") {
                    let cleanNumber = phoneNumber.replacingOccurrences(of: "[^0-9+]", with: "", options: .regularExpression)
                    if let url = URL(string: "tel://\(cleanNumber)") {
                        UIApplication.shared.open(url)
                    }
                }
                Button("Cancel", role: .cancel) { }
            } else {
                Button("OK") { }
            }
        } message: {
            if let phoneNumber = room.owner?.phone, !phoneNumber.isEmpty {
                Text("Call \(phoneNumber)?")
            } else {
                Text("Phone number not available for this listing")
            }
        }
    }
    
    private func makePhoneCall() {
        showCallAlert = true
    }
    
    // MARK: - Helpers
    
    private func amenityIcon(for amenity: String) -> String {
        switch amenity.lowercased() {
        case "wifi": return "wifi"
        case "parking": return "car.fill"
        case "gym": return "dumbbell.fill"
        case "pool": return "figure.pool.swim"
        case "laundry": return "washer.fill"
        case "air conditioning", "ac": return "air.conditioner.horizontal.fill"
        case "tv": return "tv.fill"
        case "kitchen": return "fork.knife"
        case "dishwasher": return "dishwasher.fill"
        case "doorman": return "person.badge.key.fill"
        default: return "checkmark"
        }
    }
    
    private func shareRoom() {
        let roomTitle = room.title ?? "Room Listing"
        let roomPrice = room.formattedPrice
        let roomDescription = room.description ?? ""
        
        var shareText = "\(roomTitle)\n\(roomPrice)\n\n\(roomDescription)"
        
        // Add room URL if available
        if let roomId = room.id as? String {
            shareText += "\n\nView on Roomlet: https://roomlet.app/room/\(roomId)"
        }
        
        let activityViewController = UIActivityViewController(
            activityItems: [shareText],
            applicationActivities: nil
        )
        
        // Find the topmost view controller
        guard let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
              let window = windowScene.windows.first(where: { $0.isKeyWindow }),
              var topController = window.rootViewController else {
            return
        }
        
        while let presented = topController.presentedViewController {
            topController = presented
        }
        
        // For iPad - set popover source
        if UIDevice.current.userInterfaceIdiom == .pad {
            activityViewController.popoverPresentationController?.sourceView = window
            activityViewController.popoverPresentationController?.sourceRect = CGRect(
                x: window.bounds.width - 100,
                y: 100,
                width: 0,
                height: 0
            )
        }
        
        // Present the share sheet
        topController.present(activityViewController, animated: true)
    }
    
    private func checkIfSaved() async {
        // Check if room is saved by fetching saved rooms
        do {
            let savedRooms = try await apiService.fetchSavedRooms()
            isSaved = savedRooms.contains { $0.id == room.id }
        } catch {
            // Silently fail - user might not be logged in
        }
    }
    
    private func toggleSave() async {
        guard !isSaving else { return }
        
        // Check if user is logged in
        guard apiService.authToken != nil else {
            await MainActor.run {
                saveErrorMessage = "Please sign in to save rooms"
                showSaveError = true
            }
            return
        }
        
        isSaving = true
        
        let wasSaved = isSaved
        isSaved.toggle() // Optimistic update
        
        do {
            if wasSaved {
                try await apiService.unsaveRoom(roomId: room.id)
            } else {
                try await apiService.saveRoom(roomId: room.id)
            }
        } catch {
            // Revert on error
            isSaved = wasSaved
            await MainActor.run {
                if let apiError = error as? APIError {
                    switch apiError {
                    case .networkError(let nsError):
                        saveErrorMessage = nsError.localizedDescription
                    case .decodingError(let error):
                        saveErrorMessage = error.localizedDescription
                    case .serverError(let code):
                        saveErrorMessage = "Server error: \(code)"
                    case .unauthorized:
                        saveErrorMessage = "Please sign in to save rooms"
                    case .invalidURL:
                        saveErrorMessage = "Invalid request. Please try again."
                    case .invalidResponse:
                        saveErrorMessage = "Invalid response from server. Please try again."
                    case .notFound:
                        saveErrorMessage = "Room not found."
                    }
                } else {
                    saveErrorMessage = "Failed to \(wasSaved ? "unsave" : "save") room. Please try again."
                }
                showSaveError = true
            }
        }
        
        isSaving = false
    }
    
    private func recordProfileView() async {
        // Record that current user viewed the room owner's profile
        guard let ownerId = room.owner?.id else { return }
        guard apiService.authToken != nil else { return }
        
        do {
            try await apiService.recordProfileView(viewedUserId: ownerId)
        } catch {
            // Silently fail - not critical
        }
    }
    
    private func checkBlockStatus() async {
        guard let ownerId = room.owner?.id else { return }
        guard apiService.authToken != nil else { return }
        
        do {
            let status = try await apiService.checkBlockStatus(userId: ownerId)
            await MainActor.run {
                isBlocked = status.isBlocked
            }
        } catch {
            // Silently fail - not critical
        }
    }
    
    private func blockUser() async {
        guard let ownerId = room.owner?.id else { return }
        
        do {
            _ = try await apiService.blockUser(userId: ownerId)
            await MainActor.run {
                isBlocked = true
            }
        } catch {
            print("Failed to block user: \(error)")
        }
    }
    
    private func unblockUser() async {
        guard let ownerId = room.owner?.id else { return }
        
        do {
            _ = try await apiService.unblockUser(userId: ownerId)
            await MainActor.run {
                isBlocked = false
            }
        } catch {
            print("Failed to unblock user: \(error)")
        }
    }
    
    private func openMessage() async {
        // Check if user is logged in (APIService is @MainActor, so access on main actor)
        let hasAuthToken = await MainActor.run {
            return apiService.authToken != nil
        }
        
        guard hasAuthToken else {
            await MainActor.run {
                messageErrorMessage = "Please sign in to message the owner"
                showMessageError = true
            }
            return
        }
        
        // Check if room has an owner
        guard let owner = room.owner else {
            await MainActor.run {
                messageErrorMessage = "Owner information not available"
                showMessageError = true
            }
            return
        }
        
        // Get room ID
        guard let roomId = room.id as? String else {
            await MainActor.run {
                messageErrorMessage = "Room information not available"
                showMessageError = true
            }
            return
        }
        
        do {
            // Fetch conversations
            let conversationsResponse = try await apiService.fetchConversations()
            
            // Find existing conversation for this room
            if let existingConversation = conversationsResponse.conversations.first(where: { $0.roomId == roomId }) {
                await MainActor.run {
                    selectedConversation = existingConversation
                    navigateToChat = true
                }
            } else {
                // No existing conversation, try to send a message to create one
                var messageSent = false
                var sentMessage: Message? = nil
                
                do {
                    // Try to send an initial message to create the conversation
                    sentMessage = try await apiService.sendMessage(roomId: roomId, content: "Hi, I'm interested in this room!")
                    messageSent = true
                } catch {
                    // If sending message fails, we'll still try to navigate with a manual conversation
                    print("Failed to send initial message: \(error)")
                }
                
                // Try to fetch conversations again to get the newly created one
                var newConversation: ConversationsResponse.ConversationData? = nil
                do {
                    let updatedConversations = try await apiService.fetchConversations()
                    newConversation = updatedConversations.conversations.first(where: { $0.roomId == roomId })
                } catch {
                    print("Failed to fetch updated conversations: \(error)")
                }
                
                // Use the fetched conversation if available, otherwise create one manually
                if let conversation = newConversation {
                    await MainActor.run {
                        selectedConversation = conversation
                        navigateToChat = true
                    }
                } else {
                    // Fallback: create a conversation object manually
                    // This allows navigation even if the conversation isn't in the list yet
                    let conversation = ConversationsResponse.ConversationData(
                        roomId: roomId,
                        room: room,
                        otherUser: owner,
                        lastMessage: sentMessage,
                        unreadCount: 0
                    )
                    await MainActor.run {
                        selectedConversation = conversation
                        navigateToChat = true
                    }
                }
            }
        } catch {
            await MainActor.run {
                if let apiError = error as? APIError {
                    switch apiError {
                    case .unauthorized:
                        messageErrorMessage = "Please sign in to message the owner"
                    case .networkError(let nsError):
                        messageErrorMessage = nsError.localizedDescription
                    case .decodingError(let error):
                        messageErrorMessage = error.localizedDescription
                    case .serverError(let code):
                        messageErrorMessage = "Server error: \(code)"
                    case .invalidURL:
                        messageErrorMessage = "Invalid request. Please try again."
                    case .invalidResponse:
                        messageErrorMessage = "Invalid response from server. Please try again."
                    case .notFound:
                        messageErrorMessage = "Room not found."
                    }
                } else {
                    messageErrorMessage = "Failed to open message. Please try again."
                }
                showMessageError = true
            }
        }
    }
}

// MARK: - Supporting Views

struct QuickInfoCard: View {
    let icon: String
    let value: String
    let label: String
    
    var body: some View {
        VStack(spacing: 6) {
            Image(systemName: icon)
                .font(.body)
                .foregroundColor(.appPrimary)
            Text(value)
                .font(.subheadline.weight(.semibold))
                .foregroundColor(.white)
            Text(label)
                .font(.caption)
                .foregroundColor(.appMutedForeground)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 12)
        .background(Color.appCard)
        .cornerRadius(12)
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
}

struct FeatureTag: View {
    let label: String
    let icon: String
    let color: Color
    
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.caption)
            Text(label)
                .font(.subheadline.weight(.medium))
        }
        .foregroundColor(color)
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(color.opacity(0.2))
        .cornerRadius(20)
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(color.opacity(0.3), lineWidth: 1)
        )
    }
}


#Preview {
    RoomDetailView(room: Room.sample)
        .preferredColorScheme(.dark)
}




