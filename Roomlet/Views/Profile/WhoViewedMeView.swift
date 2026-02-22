//
//  WhoViewedMeView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import Combine

struct WhoViewedMeView: View {
    @StateObject private var viewModel = WhoViewedMeViewModel()
    @Environment(\.dismiss) var dismiss
    
    var body: some View {
        NavigationStack {
            ZStack {
                Color.appBackground.ignoresSafeArea()
                
                if viewModel.isLoading {
                    ProgressView()
                        .tint(.appPrimary)
                } else if viewModel.viewers.isEmpty {
                    emptyStateView
                } else {
                    ScrollView {
                        LazyVStack(spacing: 16) {
                            ForEach(viewModel.viewers) { viewer in
                                ViewerCard(viewer: viewer)
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.top, 8)
                        .padding(.bottom, 100)
                    }
                }
            }
            .navigationTitle("Who Viewed Me")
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
            await viewModel.fetchViewers()
        }
    }
    
    private var emptyStateView: some View {
        VStack(spacing: 16) {
            Image(systemName: "eye.slash")
                .font(.system(size: 60))
                .foregroundColor(.appMutedForeground)
            
            Text("No Views Yet")
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
            
            Text("When someone views your profile, they'll appear here!")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

struct Viewer: Identifiable {
    let id: String
    let user: User
    let viewedAt: Date
    
    init(from profileViewer: ProfileViewer) {
        self.id = profileViewer.id
        self.user = profileViewer.user
        let formatter = ISO8601DateFormatter()
        self.viewedAt = formatter.date(from: profileViewer.viewedAt) ?? Date()
    }
}

struct ViewerCard: View {
    let viewer: Viewer
    
    var body: some View {
        HStack(spacing: 16) {
            AvatarView(user: viewer.user, size: 60)
            
            VStack(alignment: .leading, spacing: 4) {
                Text(viewer.user.displayName)
                    .font(.headline)
                    .foregroundColor(.white)
                
                Text("Viewed \(timeAgo(from: viewer.viewedAt))")
                    .font(.subheadline)
                    .foregroundColor(.appMutedForeground)
            }
            
            Spacer()
            
            Button(action: {}) {
                Text("Message")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(.appPrimary)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 8)
                    .background(Color.appPrimary.opacity(0.2))
                    .cornerRadius(20)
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
    
    private func timeAgo(from date: Date) -> String {
        let formatter = RelativeDateTimeFormatter()
        formatter.unitsStyle = .abbreviated
        return formatter.localizedString(for: date, relativeTo: Date())
    }
}

@MainActor
class WhoViewedMeViewModel: ObservableObject {
    @Published var viewers: [Viewer] = []
    @Published var isLoading = false
    @Published var error: String?
    
    private let apiService = APIService.shared
    
    func fetchViewers() async {
        isLoading = true
        error = nil
        
        do {
            let profileViewers = try await apiService.fetchProfileViewers()
            viewers = profileViewers.map { Viewer(from: $0) }
        } catch {
            self.error = error.localizedDescription
        }
        
        isLoading = false
    }
}

#Preview {
    WhoViewedMeView()
        .preferredColorScheme(.dark)
}

