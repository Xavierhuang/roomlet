//
//  SavedRoomsView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import Combine

struct SavedRoomsView: View {
    @StateObject private var viewModel = SavedRoomsViewModel()
    @Environment(\.dismiss) var dismiss
    
    var body: some View {
        NavigationStack {
            ZStack {
                Color.appBackground.ignoresSafeArea()
                
                if viewModel.isLoading {
                    ProgressView()
                        .tint(.appPrimary)
                } else if viewModel.savedRooms.isEmpty {
                    emptyStateView
                } else {
                    ScrollView {
                        LazyVStack(spacing: 16) {
                            ForEach(viewModel.savedRooms) { room in
                                RoomCard(room: room)
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.top, 8)
                        .padding(.bottom, 100)
                    }
                }
            }
            .navigationTitle("Saved Rooms")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Done") {
                        dismiss()
                    }
                }
            }
        }
        .task {
            await viewModel.fetchSavedRooms()
        }
    }
    
    private var emptyStateView: some View {
        VStack(spacing: 16) {
            Image(systemName: "bookmark.slash")
                .font(.system(size: 60))
                .foregroundColor(.appMutedForeground)
            
            Text("No Saved Rooms")
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
            
            Text("Tap the bookmark icon on any room to save it for later!")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

@MainActor
class SavedRoomsViewModel: ObservableObject {
    @Published var savedRooms: [Room] = []
    @Published var isLoading = false
    @Published var error: String?
    
    private let apiService = APIService.shared
    
    func fetchSavedRooms() async {
        isLoading = true
        error = nil
        
        do {
            savedRooms = try await apiService.fetchSavedRooms()
        } catch {
            self.error = error.localizedDescription
        }
        
        isLoading = false
    }
}

#Preview {
    SavedRoomsView()
        .preferredColorScheme(.dark)
}

