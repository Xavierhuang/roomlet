//
//  MyListingsView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import Combine

struct MyListingsView: View {
    @StateObject private var viewModel = MyListingsViewModel()
    @Environment(\.dismiss) var dismiss
    @State private var roomToDelete: Room?
    @State private var roomToUnlist: Room?
    @State private var showDeleteConfirmation = false
    @State private var showUnlistConfirmation = false
    
    var body: some View {
        NavigationStack {
            ZStack {
                Color.appBackground.ignoresSafeArea()
                
                if viewModel.isLoading {
                    ProgressView()
                        .tint(.appPrimary)
                } else if viewModel.rooms.isEmpty {
                    emptyStateView
                } else {
                    ScrollView {
                        LazyVStack(spacing: 16) {
                            ForEach(viewModel.rooms) { room in
                                ListingCard(
                                    room: room,
                                    onDelete: {
                                        roomToDelete = room
                                        showDeleteConfirmation = true
                                    },
                                    onUnlist: {
                                        roomToUnlist = room
                                        showUnlistConfirmation = true
                                    },
                                    onRelist: {
                                        Task {
                                            await viewModel.relistRoom(room)
                                        }
                                    }
                                )
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.top, 8)
                        .padding(.bottom, 100)
                    }
                }
            }
            .navigationTitle("My Listings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Done") {
                        dismiss()
                    }
                    .foregroundColor(.appPrimary)
                }
            }
            .alert("Delete Listing", isPresented: $showDeleteConfirmation) {
                Button("Cancel", role: .cancel) {
                    roomToDelete = nil
                }
                Button("Delete", role: .destructive) {
                    if let room = roomToDelete {
                        Task {
                            await viewModel.deleteRoom(room)
                        }
                    }
                    roomToDelete = nil
                }
            } message: {
                if let room = roomToDelete {
                    Text("Are you sure you want to permanently delete \"\(room.title)\"? This action cannot be undone.")
                }
            }
            .alert("Unlist Listing", isPresented: $showUnlistConfirmation) {
                Button("Cancel", role: .cancel) {
                    roomToUnlist = nil
                }
                Button("Unlist", role: .destructive) {
                    if let room = roomToUnlist {
                        Task {
                            await viewModel.unlistRoom(room)
                        }
                    }
                    roomToUnlist = nil
                }
            } message: {
                if let room = roomToUnlist {
                    Text("Are you sure you want to unlist \"\(room.title)\"? It will be hidden from search results but can be relisted later.")
                }
            }
        }
        .task {
            await viewModel.fetchMyRooms()
        }
    }
    
    private var emptyStateView: some View {
        VStack(spacing: 16) {
            Image(systemName: "house")
                .font(.system(size: 60))
                .foregroundColor(.appMutedForeground)
            
            Text("No Listings Yet")
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
            
            Text("Create your first room listing to get started!")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)
            
            NavigationLink(destination: RoomCreateView()) {
                HStack {
                    Image(systemName: "plus.circle.fill")
                    Text("List a Room")
                }
                .font(.headline)
                .foregroundColor(.white)
                .padding(.horizontal, 24)
                .padding(.vertical, 12)
                .background(LinearGradient.pinkGradient)
                .cornerRadius(24)
            }
            .padding(.top, 8)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

@MainActor
class MyListingsViewModel: ObservableObject {
    @Published var rooms: [Room] = []
    @Published var isLoading = false
    @Published var error: String?
    
    private let apiService = APIService.shared
    
    func fetchMyRooms() async {
        isLoading = true
        error = nil
        
        do {
            rooms = try await apiService.fetchMyRooms()
        } catch {
            self.error = error.localizedDescription
            print("Error fetching my rooms: \(error)")
        }
        
        isLoading = false
    }
    
    func deleteRoom(_ room: Room) async {
        do {
            try await apiService.deleteRoom(id: room.id)
            // Remove from local list
            rooms.removeAll { $0.id == room.id }
        } catch {
            self.error = "Failed to delete listing: \(error.localizedDescription)"
            print("Error deleting room: \(error)")
        }
    }
    
    func unlistRoom(_ room: Room) async {
        do {
            // Update status to UNAVAILABLE to hide it from search
            _ = try await apiService.updateRoom(id: room.id, updates: ["status": "UNAVAILABLE"])
            // Refresh the list
            await fetchMyRooms()
        } catch {
            self.error = "Failed to unlist: \(error.localizedDescription)"
            print("Error unlisting room: \(error)")
        }
    }
    
    func relistRoom(_ room: Room) async {
        do {
            // Update status to AVAILABLE to make it visible again
            _ = try await apiService.updateRoom(id: room.id, updates: ["status": "AVAILABLE"])
            // Refresh the list
            await fetchMyRooms()
        } catch {
            self.error = "Failed to relist: \(error.localizedDescription)"
            print("Error relisting room: \(error)")
        }
    }
}

struct ListingCard: View {
    let room: Room
    let onDelete: () -> Void
    let onUnlist: () -> Void
    let onRelist: () -> Void
    
    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 12) {
                NavigationLink(destination: RoomDetailView(room: room)) {
                    RoomCard(room: room)
                }
                .buttonStyle(PlainButtonStyle())
                
                Menu {
                    if room.status == .available {
                        Button(role: .destructive, action: onUnlist) {
                            Label("Unlist", systemImage: "eye.slash")
                        }
                    } else {
                        Button(action: onRelist) {
                            Label("Relist", systemImage: "eye")
                        }
                    }
                    
                    Button(role: .destructive, action: onDelete) {
                        Label("Delete", systemImage: "trash")
                    }
                } label: {
                    Image(systemName: "ellipsis")
                        .font(.title3)
                        .foregroundColor(.appMutedForeground)
                        .frame(width: 44, height: 44)
                        .background(Color.appCard)
                        .cornerRadius(12)
                }
            }
            
            // Status indicator
            if room.status != .available {
                HStack {
                    Image(systemName: "eye.slash.fill")
                        .font(.caption2)
                    Text(room.status == .unavailable ? "Unlisted" : room.status.rawValue.capitalized)
                        .font(.caption.weight(.medium))
                }
                .foregroundColor(.orange)
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(Color.orange.opacity(0.2))
                .cornerRadius(8)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.leading, 16)
            }
        }
    }
}

#Preview {
    MyListingsView()
        .preferredColorScheme(.dark)
}

