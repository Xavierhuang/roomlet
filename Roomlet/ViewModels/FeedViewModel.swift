//
//  FeedViewModel.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation
import Combine

@MainActor
class FeedViewModel: ObservableObject {
    @Published var rooms: [Room] = []
    @Published var filteredRooms: [Room] = []
    @Published var isLoading = false
    @Published var error: String?
    @Published var searchText: String = ""
    @Published var filters: RoomFilters = RoomFilters()
    
    private let apiService = APIService.shared
    
    init() {
        // Start with empty array - will load from API
        #if DEBUG
        // Only use sample data in debug mode for SwiftUI previews
        rooms = []
        filteredRooms = []
        #else
        rooms = []
        filteredRooms = []
        #endif
    }
    
    func fetchRooms() async {
        isLoading = true
        error = nil
        
        do {
            rooms = try await apiService.fetchRooms()
            // If API returns empty array, use sample data as fallback
            if rooms.isEmpty {
                #if DEBUG
                rooms = Room.samples
                #endif
            }
            applyFilters()
        } catch {
            self.error = error.localizedDescription
            // Use sample data as fallback when API fails
            #if DEBUG
            if rooms.isEmpty {
                rooms = Room.samples
            }
            #endif
            applyFilters()
        }
        
        isLoading = false
    }
    
    func searchRooms(query: String) async {
        searchText = query
        
        guard !query.isEmpty else {
            await fetchRooms()
            return
        }
        
        isLoading = true
        error = nil
        
        do {
            rooms = try await apiService.searchRooms(query: query)
            applyFilters()
        } catch {
            self.error = error.localizedDescription
            #if DEBUG
            if rooms.isEmpty {
                rooms = Room.samples
            }
            #endif
            applyFilters()
        }
        
        isLoading = false
    }
    
    func applyFilters() {
        // If no filters or search, show all rooms
        guard filters.hasActiveFilters || !searchText.isEmpty else {
            filteredRooms = rooms
            return
        }
        
        var result = rooms
        
        // Apply search text filter
        if !searchText.isEmpty {
            let query = searchText.lowercased()
            result = result.filter { room in
                room.title.lowercased().contains(query) ||
                room.description.lowercased().contains(query) ||
                room.city?.lowercased().contains(query) ?? false ||
                room.address?.lowercased().contains(query) ?? false ||
                room.locationString.lowercased().contains(query)
            }
        }
        
        // Apply price filter
        if let minPrice = filters.minPrice {
            result = result.filter { $0.price >= minPrice }
        }
        if let maxPrice = filters.maxPrice {
            result = result.filter { $0.price <= maxPrice }
        }
        
        // Apply bedrooms filter
        if let bedrooms = filters.bedrooms {
            result = result.filter { $0.bedrooms >= bedrooms }
        }
        
        // Apply location filter
        if let location = filters.location, !location.isEmpty {
            let locationLower = location.lowercased()
            result = result.filter { room in
                room.city?.lowercased().contains(locationLower) ?? false ||
                room.address?.lowercased().contains(locationLower) ?? false ||
                room.locationString.lowercased().contains(locationLower)
            }
        }
        
        // Apply amenities filter
        if let amenities = filters.amenities, !amenities.isEmpty {
            result = result.filter { room in
                guard let roomAmenities = room.amenities else { return false }
                return amenities.allSatisfy { amenity in
                    roomAmenities.contains { $0.localizedCaseInsensitiveContains(amenity) }
                }
            }
        }
        
        // Apply property type filter
        if let propertyType = filters.propertyType {
            result = result.filter { room in
                room.propertyType?.localizedCaseInsensitiveContains(propertyType) ?? false
            }
        }
        
        // Apply pet friendly filter
        if let petFriendly = filters.petFriendly {
            result = result.filter { $0.petFriendly == petFriendly }
        }
        
        // Apply furnished filter
        if let furnished = filters.furnished {
            result = result.filter { $0.furnished == furnished }
        }
        
        // Apply utilities included filter
        if let utilitiesIncluded = filters.utilitiesIncluded {
            result = result.filter { $0.utilitiesIncluded == utilitiesIncluded }
        }
        
        filteredRooms = result
    }
    
    func setFilters(_ newFilters: RoomFilters) {
        filters = newFilters
        applyFilters()
    }
    
    func clearFilters() {
        filters = RoomFilters()
        searchText = ""
        applyFilters()
    }
}




