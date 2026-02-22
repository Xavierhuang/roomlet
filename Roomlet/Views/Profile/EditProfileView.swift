//
//  EditProfileView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import PhotosUI

struct EditProfileView: View {
    @Environment(\.dismiss) var dismiss
    @ObservedObject var viewModel: ProfileViewModel
    
    @State private var name: String = ""
    @State private var bio: String = ""
    @State private var birthdate: Date = Calendar.current.date(byAdding: .year, value: -25, to: Date()) ?? Date()
    @State private var occupation: String = ""
    @State private var budgetMin: String = ""
    @State private var budgetMax: String = ""
    @State private var moveInDate: String = ""
    @State private var instagramUrl: String = ""
    @State private var selectedTags: [String] = []
    @State private var customTagInput: String = ""
    
    @State private var selectedProfileImage: UIImage?
    @State private var photosPickerItem: PhotosPickerItem?
    @State private var isUploadingImage = false
    @State private var isSaving = false
    @State private var errorMessage: String?
    
    let availableTags = [
        ("Creative", "paintbrush.fill", Color.tagPink),
        ("Plant Parent", "leaf.fill", Color.tagGreen),
        ("Night Owl", "moon.fill", Color.tagPurple),
        ("Early Bird", "sunrise.fill", Color.tagAmber),
        ("Pet Lover", "pawprint.fill", Color.tagCoral),
        ("Foodie", "fork.knife", Color.tagPink),
        ("Fitness", "figure.run", Color.tagGreen),
        ("Music", "music.note", Color.tagPurple),
        ("Gaming", "gamecontroller.fill", Color.tagAmber),
        ("Bookworm", "book.fill", Color.tagCoral),
    ]
    
    var body: some View {
        NavigationStack {
            Form {
                Section(header: Text("Profile Picture")) {
                    HStack {
                        Spacer()
                        VStack(spacing: 12) {
                            if let selectedProfileImage = selectedProfileImage {
                                Image(uiImage: selectedProfileImage)
                                    .resizable()
                                    .aspectRatio(contentMode: .fill)
                                    .frame(width: 120, height: 120)
                                    .clipShape(Circle())
                                    .overlay(
                                        Circle()
                                            .stroke(Color.appPrimary, lineWidth: 3)
                                    )
                            } else if let avatarUrl = viewModel.user?.avatarUrl, let url = URL(string: avatarUrl) {
                                CachedAsyncImage(url: url) { image in
                                    image
                                        .resizable()
                                        .aspectRatio(contentMode: .fill)
                                } placeholder: {
                                    placeholderAvatar
                                }
                                .frame(width: 120, height: 120)
                                .clipShape(Circle())
                                .overlay(
                                    Circle()
                                        .stroke(Color.appPrimary, lineWidth: 3)
                                )
                                .id("\(avatarUrl)-\(viewModel.avatarRefreshTrigger.uuidString)") // Force refresh when avatarUrl or trigger changes
                            } else {
                                placeholderAvatar
                            }
                            
                            PhotosPicker(selection: $photosPickerItem, matching: .images) {
                                HStack {
                                    Image(systemName: "camera.fill")
                                    Text(selectedProfileImage != nil ? "Change Photo" : "Choose Photo")
                                }
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.appPrimary)
                                .padding(.horizontal, 16)
                                .padding(.vertical, 8)
                                .background(Color.appPrimary.opacity(0.1))
                                .cornerRadius(8)
                            }
                            .disabled(isUploadingImage)
                            
                            if isUploadingImage {
                                ProgressView()
                                    .scaleEffect(0.8)
                            }
                        }
                        Spacer()
                    }
                    .padding(.vertical, 8)
                }
                
                if let error = errorMessage {
                    Section {
                        Text(error)
                            .foregroundColor(.red)
                            .font(.caption)
                    }
                }
                
                Section(header: Text("Basic Information")) {
                    TextField("Name", text: $name)
                    TextField("Bio", text: $bio, axis: .vertical)
                        .lineLimit(3...6)
                    
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Birthdate")
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                        DatePicker("", selection: $birthdate, displayedComponents: .date)
                            .datePickerStyle(.compact)
                    }
                    .padding(.vertical, 4)
                    
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Occupation")
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                        TextField("e.g., Software Engineer, Designer, Student", text: $occupation)
                    }
                    .padding(.vertical, 4)
                }
                
                Section(header: Text("Housing Preferences")) {
                    HStack {
                        TextField("Min Budget", text: $budgetMin)
                            .keyboardType(.numberPad)
                        Text("-")
                            .foregroundColor(.gray)
                        TextField("Max Budget", text: $budgetMax)
                            .keyboardType(.numberPad)
                    }
                    
                    TextField("Move-in Date", text: $moveInDate)
                        .placeholder(when: moveInDate.isEmpty) {
                            Text("e.g., Feb 1, 2025 or Flexible")
                                .foregroundColor(.gray)
                        }
                }
                
                Section(header: Text("Interests & Tags")) {
                    // Custom tag input
                    HStack {
                        TextField("Add custom tag", text: $customTagInput)
                            .onSubmit {
                                addCustomTag()
                            }
                        
                        Button(action: addCustomTag) {
                            Image(systemName: "plus.circle.fill")
                                .font(.title3)
                                .foregroundColor(.appPrimary)
                        }
                        .disabled(customTagInput.trimmingCharacters(in: .whitespaces).isEmpty)
                    }
                    .padding(.bottom, 8)
                    
                    // Display all tags (predefined + custom)
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 100))], spacing: 12) {
                        // Predefined tags
                        ForEach(availableTags, id: \.0) { tag in
                            TagButton(
                                tagName: tag.0,
                                icon: tag.1,
                                color: tag.2,
                                selectedTags: $selectedTags
                            )
                        }
                        
                        // Custom tags (tags not in availableTags)
                        ForEach(customTags, id: \.self) { tagName in
                            CustomTagButton(
                                tagName: tagName,
                                selectedTags: $selectedTags
                            )
                        }
                    }
                    .padding(.vertical, 8)
                }
                
                Section(header: Text("Social Links")) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Instagram Username")
                            .font(.subheadline)
                            .foregroundColor(.secondary)
                        TextField("@username", text: $instagramUrl)
                    }
                    .padding(.vertical, 4)
                }
                
                // Add spacing at the bottom to ensure all content is scrollable
                Section {
                    EmptyView()
                }
                .frame(height: 100)
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets())
            }
            .navigationTitle("Edit Profile")
            .navigationBarTitleDisplayMode(.inline)
            .contentMargins(.bottom, 100, for: .scrollContent)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Save") {
                        Task {
                            await saveProfile()
                        }
                    }
                    .disabled(isSaving || name.isEmpty)
                }
            }
            .onAppear {
                name = viewModel.user?.name ?? ""
                bio = viewModel.user?.bio ?? ""
                // Load birthdate from user object if available, otherwise calculate from age
                if let userBirthdate = viewModel.user?.birthdateDate {
                    birthdate = userBirthdate
                } else if let age = viewModel.age {
                    birthdate = Calendar.current.date(byAdding: .year, value: -age, to: Date()) ?? Date()
                }
                occupation = viewModel.occupation ?? ""
                budgetMin = viewModel.budgetMin ?? ""
                budgetMax = viewModel.budgetMax ?? ""
                moveInDate = viewModel.moveInDate
                instagramUrl = viewModel.instagramUrl ?? ""
                selectedTags = viewModel.selectedTags
            }
            .onChange(of: photosPickerItem) { oldValue, newValue in
                Task {
                    await loadProfileImage(from: newValue)
                }
            }
        }
    }
    
    // Get custom tags (tags that aren't in the predefined list)
    private var customTags: [String] {
        selectedTags.filter { tagName in
            !availableTags.contains { $0.0 == tagName }
        }.sorted()
    }
    
    
    private func addCustomTag() {
        let trimmed = customTagInput.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else { return }
        
        // Don't add if it's already selected
        guard !selectedTags.contains(trimmed) else {
            customTagInput = ""
            return
        }
        
        selectedTags.append(trimmed)
        customTagInput = ""
    }
    
    private var placeholderAvatar: some View {
        Circle()
            .fill(LinearGradient.purpleToPink)
            .frame(width: 120, height: 120)
            .overlay(
                Text(viewModel.user?.initials ?? "U")
                    .font(.system(size: 48, weight: .semibold))
                    .foregroundColor(.white)
            )
            .overlay(
                Circle()
                    .stroke(Color.appPrimary, lineWidth: 3)
            )
    }
    
    private func loadProfileImage(from item: PhotosPickerItem?) async {
        guard let item = item else { return }
        
        if let data = try? await item.loadTransferable(type: Data.self),
           let image = UIImage(data: data) {
            await MainActor.run {
                selectedProfileImage = image
            }
        }
    }
    
    private func saveProfile() async {
        await MainActor.run {
            isSaving = true
            isUploadingImage = false
            errorMessage = nil
        }
        
        do {
            // Upload profile picture if selected
            var avatarUrl: String? = nil
            if let selectedProfileImage = selectedProfileImage {
                await MainActor.run {
                    isUploadingImage = true
                }
                
                // Resize image to max 1024x1024 for faster upload (profile pictures don't need full resolution)
                let resizedImage = selectedProfileImage.resized(toMaxSize: 1024)
                
                // Convert UIImage to JPEG data with compression
                guard let imageData = resizedImage.jpegData(compressionQuality: 0.8) else {
                    await MainActor.run {
                        errorMessage = "Failed to process image"
                        isSaving = false
                        isUploadingImage = false
                    }
                    return
                }
                
                // Upload image with timeout
                let uploadResponse = try await withTimeout(seconds: 30) {
                    try await APIService.shared.uploadImage(
                        imageData: imageData,
                        filename: "profile.jpg",
                        type: "avatar"
                    )
                }
                
                // Convert relative URL to absolute URL
                if uploadResponse.url.hasPrefix("/") {
                    avatarUrl = "https://roomlet.app\(uploadResponse.url)"
                } else {
                    avatarUrl = uploadResponse.url
                }
                
                await MainActor.run {
                    isUploadingImage = false
                }
            }
            
            // Calculate age from birthdate
            let age = Calendar.current.dateComponents([.year], from: birthdate, to: Date()).year ?? 25
            
            // Update basic user info with timeout
            let updatedUser = try await withTimeout(seconds: 15) {
                try await APIService.shared.updateProfile(
                    name: name.isEmpty ? nil : name,
                    bio: bio.isEmpty ? nil : bio,
                    birthdate: birthdate,
                    instagramUrl: instagramUrl.isEmpty ? nil : instagramUrl,
                    avatarUrl: avatarUrl
                )
            }
            
            // Update matching profile with additional info (with timeout)
            // Make this non-blocking - if it fails, we still want to save the basic profile
            Task {
                do {
                    try await withTimeout(seconds: 15) {
                        // Only send moveInDate if it's not "Not set"
                        let moveInDateValue = (moveInDate.isEmpty || moveInDate == "Not set") ? nil : moveInDate
                        
                        if let budgetMinInt = Int(budgetMin), let budgetMaxInt = Int(budgetMax) {
                            try await APIService.shared.updateMatchingProfile(
                                age: age,
                                occupation: occupation.isEmpty ? nil : occupation,
                                bio: bio.isEmpty ? nil : bio,
                                budgetMin: budgetMinInt,
                                budgetMax: budgetMaxInt,
                                moveInDate: moveInDateValue,
                                tags: Array(selectedTags)
                            )
                        } else {
                            try await APIService.shared.updateMatchingProfile(
                                age: age,
                                occupation: occupation.isEmpty ? nil : occupation,
                                bio: bio.isEmpty ? nil : bio,
                                budgetMin: nil,
                                budgetMax: nil,
                                moveInDate: moveInDateValue,
                                tags: Array(selectedTags)
                            )
                        }
                    }
                } catch {
                    // Log error but don't block the save - basic profile is already saved
                    print("Failed to update matching profile: \(error.localizedDescription)")
                }
            }
            
            // Update viewModel immediately with the updated user (including new avatarUrl)
            // This ensures the UI updates immediately in both EditProfileView and ProfileView
            await MainActor.run {
                // Update user first - this will trigger UI updates in both views
                viewModel.user = updatedUser
                APIService.shared.currentUser = updatedUser
                
                // Force avatar refresh by updating the trigger
                // This ensures AsyncImage reloads even if the URL is the same
                if avatarUrl != nil {
                    viewModel.avatarRefreshTrigger = UUID()
                }
                
                // Update other viewModel properties
                viewModel.occupation = occupation
                viewModel.budgetMin = budgetMin
                viewModel.budgetMax = budgetMax
                viewModel.moveInDate = moveInDate
                viewModel.instagramUrl = instagramUrl
                viewModel.selectedTags = selectedTags
                
                // Mark profile as updated and skip next fetch to avoid redundant request
                viewModel.profileLastUpdated = Date()
                viewModel.skipNextFetch = true
                
                // Clear selected image so the uploaded image from server is displayed
                selectedProfileImage = nil
                photosPickerItem = nil
                
                isSaving = false
            }
            
            // Dismiss immediately - ProfileView will refresh on appear
            await MainActor.run {
                dismiss()
            }
        } catch {
            await MainActor.run {
                isSaving = false
                isUploadingImage = false
                
                // Handle rate limit errors with user-friendly message
                if let apiError = error as? APIError,
                   case .networkError(let nsError) = apiError,
                   let error = nsError as? NSError,
                   error.code == 429 {
                    errorMessage = "Rate limit exceeded. Please wait a moment and try again."
                } else if let apiError = error as? APIError {
                    errorMessage = apiError.localizedDescription
                } else {
                    errorMessage = error.localizedDescription
                }
            }
        }
    }
    
    // Helper function to add timeout to async operations
    private func withTimeout<T>(seconds: TimeInterval, operation: @escaping () async throws -> T) async throws -> T {
        try await withThrowingTaskGroup(of: T.self) { group in
            group.addTask {
                try await operation()
            }
            
            group.addTask {
                try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
                throw NSError(domain: "TimeoutError", code: -1001, userInfo: [NSLocalizedDescriptionKey: "Request timed out after \(Int(seconds)) seconds"])
            }
            
            let result = try await group.next()!
            group.cancelAll()
            return result
        }
    }
}

struct TagButton: View {
    let tagName: String
    let icon: String
    let color: Color
    @Binding var selectedTags: [String]
    
    private var isSelected: Bool {
        selectedTags.contains(tagName)
    }
    
    var body: some View {
        Button(action: {
            if let index = selectedTags.firstIndex(of: tagName) {
                selectedTags.remove(at: index)
            } else {
                selectedTags.append(tagName)
            }
        }) {
            HStack(spacing: 4) {
                Image(systemName: icon)
                    .font(.caption2)
                Text(tagName)
                    .font(.caption.weight(.medium))
            }
            .foregroundColor(isSelected ? .white : color)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(isSelected ? color : color.opacity(0.2))
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(color, lineWidth: isSelected ? 0 : 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

struct CustomTagButton: View {
    let tagName: String
    @Binding var selectedTags: [String]
    
    private var isSelected: Bool {
        selectedTags.contains(tagName)
    }
    
    var body: some View {
        Button(action: {
            if let index = selectedTags.firstIndex(of: tagName) {
                selectedTags.remove(at: index)
            } else {
                selectedTags.append(tagName)
            }
        }) {
            HStack(spacing: 4) {
                Text(tagName)
                    .font(.caption.weight(.medium))
            }
            .foregroundColor(isSelected ? .white : .appPrimary)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(isSelected ? Color.appPrimary : Color.appPrimary.opacity(0.2))
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Color.appPrimary, lineWidth: isSelected ? 0 : 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

extension View {
    func placeholder<Content: View>(
        when shouldShow: Bool,
        alignment: Alignment = .leading,
        @ViewBuilder placeholder: () -> Content) -> some View {
        
        ZStack(alignment: alignment) {
            placeholder().opacity(shouldShow ? 1 : 0)
            self
        }
    }
}

#Preview {
    EditProfileView(viewModel: ProfileViewModel())
        .preferredColorScheme(.dark)
}
