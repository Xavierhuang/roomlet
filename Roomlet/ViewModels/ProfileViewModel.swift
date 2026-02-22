//
//  ProfileViewModel.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import Combine

@MainActor
class ProfileViewModel: ObservableObject {
    @Published var user: User? = nil
    @Published var isLoading = false
    @Published var error: String?
    @Published var avatarRefreshTrigger: UUID = UUID() // Force avatar refresh when changed
    @Published var profileLastUpdated: Date? = nil // Track when profile was last updated
    
    // Debounce fetch requests to prevent rate limiting
    private var fetchTask: Task<Void, Never>?
    private var lastFetchTime: Date?
    var skipNextFetch: Bool = false // Skip fetch if we just updated locally
    private let minFetchInterval: TimeInterval = 5.0 // Minimum 5 seconds between fetches
    
    // Stats
    @Published var matchCount = 0
    @Published var savedCount = 0
    
    // Preferences
    @Published var budgetRange = "Not set"
    @Published var neighborhoods = "Not set"
    @Published var moveInDate = "Not set"
    @Published var occupation: String?
    @Published var budgetMin: String?
    @Published var budgetMax: String?
    @Published var instagramUrl: String?
    @Published var selectedTags: [String] = []
    
    // Tags
    var tags: [(String, String, Color)] {
        guard user != nil else { return [] }
        // Map selected tags to display format
        let tagMap: [String: (String, Color)] = [
            "Creative": ("paintbrush.fill", Color.tagPink),
            "Plant Parent": ("leaf.fill", Color.tagGreen),
            "Night Owl": ("moon.fill", Color.tagPurple),
            "Early Bird": ("sunrise.fill", Color.tagAmber),
            "Pet Lover": ("pawprint.fill", Color.tagCoral),
            "Foodie": ("fork.knife", Color.tagPink),
            "Fitness": ("figure.run", Color.tagGreen),
            "Music": ("music.note", Color.tagPurple),
            "Gaming": ("gamecontroller.fill", Color.tagAmber),
            "Bookworm": ("book.fill", Color.tagCoral),
        ]
        
        // Return all tags - predefined with icons, custom with default icon
        return selectedTags.map { tagName in
            if let (icon, color) = tagMap[tagName] {
                return (tagName, icon, color)
            } else {
                // Custom tag - use default icon and color
                return (tagName, "tag.fill", Color.appPrimary)
            }
        }
    }
    
    var isVerified: Bool {
        user?.isVerified ?? false
    }
    
    var age: Int? {
        // Calculate age from birthdate in User model
        guard let user = user,
              let birthdateString = user.birthdate,
              let birthdate = user.birthdateDate else {
            return nil
        }
        return Calendar.current.dateComponents([.year], from: birthdate, to: Date()).year
    }
    
    var budgetRangeDisplay: String {
        if let min = budgetMin, let max = budgetMax, !min.isEmpty, !max.isEmpty {
            return "$\(min) - $\(max)/mo"
        }
        return budgetRange != "Not set" ? budgetRange : "Not set"
    }
    
    private let apiService = APIService.shared
    
    init() {
        // Only fetch if user is authenticated
        if apiService.authToken != nil {
            Task {
                await fetchProfile()
            }
        }
    }
    
    func fetchProfile() async {
        guard apiService.authToken != nil else {
            user = nil
            return
        }
        
        // Skip fetch if we just updated locally (to avoid redundant requests)
        if skipNextFetch {
            skipNextFetch = false
            return
        }
        
        // Cancel any pending fetch
        fetchTask?.cancel()
        
        // Debounce: if we just fetched recently, wait a bit
        if let lastFetch = lastFetchTime,
           Date().timeIntervalSince(lastFetch) < minFetchInterval {
            // Wait for the minimum interval
            let waitTime = minFetchInterval - Date().timeIntervalSince(lastFetch)
            try? await Task.sleep(nanoseconds: UInt64(waitTime * 1_000_000_000))
        }
        
        // Check if we should still fetch (might have been cancelled)
        guard apiService.authToken != nil else {
            user = nil
            return
        }
        
        lastFetchTime = Date()
        isLoading = true
        
        do {
            user = try await apiService.fetchCurrentUser()
            
            // Fetch matching profile to get tags, occupation, budget, etc.
            do {
                let matchingProfile = try await apiService.fetchUserProfile()
                
                // Extract tags from preferences or lifestyleVector
                if let preferences = matchingProfile.preferences,
                   let tagsDict = preferences["tags"]?.value as? [String] {
                    selectedTags = tagsDict
                } else if let lifestyleVector = matchingProfile.lifestyleVector,
                          let interests = lifestyleVector["interests"]?.value as? [String] {
                    selectedTags = interests
                }
                
                // Extract occupation
                occupation = matchingProfile.occupation
                
                // Extract budget from housingNeeds
                if let housingNeeds = matchingProfile.housingNeeds,
                   let budget = housingNeeds["budget"]?.value as? [String: Any] {
                    if let min = budget["min"] as? Int {
                        budgetMin = String(min)
                    }
                    if let max = budget["max"] as? Int {
                        budgetMax = String(max)
                    }
                }
                
                // Extract moveInDate from housingNeeds
                if let housingNeeds = matchingProfile.housingNeeds,
                   let moveIn = housingNeeds["moveInDate"]?.value as? String {
                    moveInDate = moveIn
                }
            } catch {
                // If matching profile doesn't exist yet, that's okay - user just hasn't set it up
                print("No matching profile found: \(error.localizedDescription)")
            }
            
            // Fetch additional profile data here (matches, saved rooms)
            // For now, reset to defaults
            matchCount = 0
            savedCount = 0
        } catch {
            self.error = error.localizedDescription
            user = nil
        }
        
        isLoading = false
    }
    
    func fetchUser() async {
        guard apiService.authToken != nil else {
            user = nil
            return
        }
        
        do {
            user = try await apiService.fetchCurrentUser()
        } catch {
            self.error = error.localizedDescription
            user = nil
        }
    }
    
    func signOut() {
        apiService.signOut()
        // Clear all user data
        user = nil
        matchCount = 0
        savedCount = 0
        budgetRange = "Not set"
        neighborhoods = "Not set"
        moveInDate = "Not set"
        occupation = nil
        budgetMin = nil
        budgetMax = nil
        instagramUrl = nil
        selectedTags = []
    }
}




