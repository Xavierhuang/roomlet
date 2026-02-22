//
//  FeedView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct FeedView: View {
    @StateObject private var viewModel = FeedViewModel()
    @State private var selectedFilter = "all"
    @State private var showSearchView = false
    @State private var showFilterView = false
    @State private var showLoginForListRoom = false
    @EnvironmentObject var apiService: APIService
    
    let filters = [
        ("all", "Available Now", "bolt.fill"),
        ("verified", "Verified", "checkmark.seal.fill"),
        ("pet", "Pet Friendly", "pawprint.fill")
    ]
    
    var body: some View {
        NavigationStack {
            ZStack(alignment: .bottomTrailing) {
                ScrollView {
                    VStack(spacing: 0) {
                    // Filter pills
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(filters, id: \.0) { filter in
                                FilterPill(
                                    title: filter.1,
                                    icon: filter.2,
                                    isSelected: selectedFilter == filter.0
                                ) {
                                    selectedFilter = filter.0
                                }
                            }
                        }
                        .padding(.horizontal, 16)
                    }
                    .padding(.vertical, 12)
                    
                    // Progress bar
                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Rectangle()
                                .fill(Color.appMuted)
                                .frame(height: 3)
                            
                            Rectangle()
                                .fill(LinearGradient.pinkGradient)
                                .frame(
                                    width: (geo.size.width.isNaN || geo.size.width.isInfinite) 
                                        ? 0 
                                        : max(0, geo.size.width * 0.6), 
                                    height: 3
                                )
                        }
                    }
                    .frame(height: 3)
                    
                    // New spots indicator
                    HStack(spacing: 6) {
                        Image(systemName: "sparkles")
                            .font(.caption)
                        Text("\(viewModel.rooms.count) new spots in the last hour")
                            .font(.subheadline.weight(.medium))
                    }
                    .foregroundColor(.appPrimary)
                    .padding(.vertical, 12)
                    
                    // Room listings
                    let displayRooms = (viewModel.filters.hasActiveFilters || !viewModel.searchText.isEmpty) 
                        ? viewModel.filteredRooms 
                        : viewModel.rooms
                    
                    LazyVStack(spacing: 16) {
                        if displayRooms.isEmpty && !viewModel.isLoading {
                            VStack(spacing: 16) {
                                Image(systemName: "magnifyingglass")
                                    .font(.system(size: 48))
                                    .foregroundColor(.appMutedForeground)
                                
                                Text("No rooms found")
                                    .font(.headline)
                                    .foregroundColor(.white)
                                
                                Text("Try adjusting your search or filters")
                                    .font(.subheadline)
                                    .foregroundColor(.appMutedForeground)
                                    .multilineTextAlignment(.center)
                                
                                if viewModel.filters.hasActiveFilters || !viewModel.searchText.isEmpty {
                                    Button("Clear Filters") {
                                        viewModel.clearFilters()
                                        viewModel.searchText = ""
                                    }
                                    .font(.body.weight(.semibold))
                                    .foregroundColor(.appPrimary)
                                    .padding(.horizontal, 20)
                                    .padding(.vertical, 12)
                                    .background(Color.appPrimary.opacity(0.2))
                                    .cornerRadius(12)
                                }
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.top, 60)
                        } else {
                            ForEach(displayRooms) { room in
                                NavigationLink(destination: RoomDetailView(room: room)) {
                                    RoomCard(room: room)
                                }
                                .buttonStyle(PlainButtonStyle())
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 100)
                }
                }
                .background(Color.appBackground)
                
                // Floating List Room button - visible to everyone
                Group {
                    if apiService.authToken != nil {
                        NavigationLink(destination: RoomCreateView()) {
                            Image(systemName: "plus")
                                .font(.title2.weight(.semibold))
                                .foregroundColor(.white)
                                .frame(width: 56, height: 56)
                                .background(LinearGradient.pinkGradient)
                                .clipShape(Circle())
                                .shadow(color: Color.appPrimary.opacity(0.4), radius: 8, x: 0, y: 4)
                        }
                    } else {
                        Button(action: {
                            showLoginForListRoom = true
                        }) {
                            Image(systemName: "plus")
                                .font(.title2.weight(.semibold))
                                .foregroundColor(.white)
                                .frame(width: 56, height: 56)
                                .background(LinearGradient.pinkGradient)
                                .clipShape(Circle())
                                .shadow(color: Color.appPrimary.opacity(0.4), radius: 8, x: 0, y: 4)
                        }
                    }
                }
                .padding(.trailing, 20)
                .padding(.bottom, 100) // Account for tab bar
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Hey there")
                            .font(.title2.weight(.bold))
                            .foregroundColor(.white)
                        Text("Fresh cribs just dropped")
                            .font(.caption)
                            .foregroundColor(.appMutedForeground)
                    }
                }
                
                ToolbarItem(placement: .navigationBarTrailing) {
                    HStack(spacing: 8) {
                        Button(action: {
                            showSearchView = true
                        }) {
                            Image(systemName: "magnifyingglass")
                                .font(.body.weight(.medium))
                                .foregroundColor(.white)
                                .frame(width: 40, height: 40)
                                .background(Color.appCard)
                                .cornerRadius(12)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12)
                                        .stroke(Color.appBorder, lineWidth: 1)
                                )
                        }
                        
                        Button(action: {
                            showFilterView = true
                        }) {
                            ZStack(alignment: .topTrailing) {
                                Image(systemName: "slider.horizontal.3")
                                    .font(.body.weight(.medium))
                                    .foregroundColor(.white)
                                    .frame(width: 40, height: 40)
                                    .background(Color.appCard)
                                    .cornerRadius(12)
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 12)
                                            .stroke(Color.appBorder, lineWidth: 1)
                                    )
                                
                                if viewModel.filters.hasActiveFilters {
                                    Circle()
                                        .fill(Color.appPrimary)
                                        .frame(width: 8, height: 8)
                                        .offset(x: -4, y: 4)
                                }
                            }
                        }
                    }
                }
            }
        }
        .sheet(isPresented: $showSearchView) {
            SearchView(searchText: $viewModel.searchText) { query in
                Task {
                    await viewModel.searchRooms(query: query)
                }
            }
        }
        .sheet(isPresented: $showFilterView) {
            FilterView(filters: $viewModel.filters) { filters in
                viewModel.setFilters(filters)
            }
        }
        .sheet(isPresented: $showLoginForListRoom) {
            LoginView()
        }
        .task {
            await viewModel.fetchRooms()
        }
        .onChange(of: selectedFilter) { _, newValue in
            // Apply quick filter pills
            var newFilters = viewModel.filters
            
            switch newValue {
            case "verified":
                // Filter by verified owners - would need to check owner.isVerified
                // For now, just reset other filters
                break
            case "pet":
                newFilters.petFriendly = true
                viewModel.setFilters(newFilters)
            default:
                viewModel.clearFilters()
            }
        }
    }
}

struct FilterPill: View {
    let title: String
    let icon: String
    let isSelected: Bool
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 6) {
                Image(systemName: icon)
                    .font(.caption)
                Text(title)
                    .font(.subheadline.weight(.medium))
            }
            .foregroundColor(isSelected ? .appPrimary : .white)
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .background(isSelected ? Color.appPrimary.opacity(0.2) : Color.appCard)
            .cornerRadius(20)
            .overlay(
                RoundedRectangle(cornerRadius: 20)
                    .stroke(isSelected ? Color.appPrimary.opacity(0.5) : Color.appBorder, lineWidth: 1)
            )
        }
    }
}

#Preview {
    FeedView()
        .preferredColorScheme(.dark)
}








