//
//  MatchViewModel.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation
import Combine

@MainActor
class MatchViewModel: ObservableObject {
    @Published var profiles: [RoommateProfile] = []
    @Published var isLoading = false
    @Published var error: String?
    @Published var newMatchCount = 3
    
    private let apiService = APIService.shared
    private var allProfiles: [RoommateProfile] = []
    
    var topProfile: RoommateProfile? {
        profiles.last
    }
    
    init() {
        // Start with empty array - will load from API
        #if DEBUG
        // Only use sample profiles in debug mode for SwiftUI previews
        allProfiles = RoommateProfile.samples
        profiles = allProfiles
        #else
        allProfiles = []
        profiles = []
        #endif
        
        // Fetch from API if logged in
        if apiService.authToken != nil {
            Task {
                await fetchMatches()
            }
        }
    }
    
    func swipe(profile: RoommateProfile, direction: SwipeCard.SwipeDirection) {
        // Remove from visible profiles immediately for smooth UX
        profiles.removeAll { $0.id == profile.id }
        
        // Send to API if user is logged in
        if apiService.authToken != nil {
            Task {
                do {
                    let _ = try await apiService.swipeOnListing(
                        listingId: profile.id,
                        action: direction == .right ? "like" : "pass"
                    )
                } catch {
                    print("Swipe error: \(error)")
                    // Optionally show error to user
                }
            }
        }
    }
    
    func reset() {
        profiles = allProfiles
    }
    
    func fetchMatches() async {
        isLoading = true
        error = nil
        
        do {
            let matches = try await apiService.fetchMatches()
            // TODO: Convert matches to RoommateProfile format
            // For now, if no matches, keep existing profiles
            // In production, you'll need to map Match objects to RoommateProfile
            if matches.isEmpty {
                #if DEBUG
                // Only use samples in debug if no matches
                if profiles.isEmpty {
                    profiles = RoommateProfile.samples
                }
                #endif
            }
        } catch {
            self.error = error.localizedDescription
            #if DEBUG
            // Only use samples in debug mode on error
            if profiles.isEmpty {
                profiles = RoommateProfile.samples
            }
            #endif
        }
        
        isLoading = false
    }
}




