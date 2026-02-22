//
//  MyMatchesView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import Combine

struct MyMatchesView: View {
    @StateObject private var viewModel = MyMatchesViewModel()
    @Environment(\.dismiss) var dismiss
    
    var body: some View {
        NavigationStack {
            ZStack {
                Color.appBackground.ignoresSafeArea()
                
                if viewModel.isLoading {
                    ProgressView()
                        .tint(.appPrimary)
                } else if viewModel.matches.isEmpty {
                    emptyStateView
                } else {
                    ScrollView {
                        LazyVStack(spacing: 16) {
                            ForEach(viewModel.matches) { match in
                                MatchCard(match: match)
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.top, 8)
                        .padding(.bottom, 100)
                    }
                }
            }
            .navigationTitle("My Matches")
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
            await viewModel.fetchMatches()
        }
    }
    
    private var emptyStateView: some View {
        VStack(spacing: 16) {
            Image(systemName: "heart.slash")
                .font(.system(size: 60))
                .foregroundColor(.appMutedForeground)
            
            Text("No Matches Yet")
                .font(.title2.weight(.bold))
                .foregroundColor(.white)
            
            Text("Start swiping to find your perfect roommate match!")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

@MainActor
class MyMatchesViewModel: ObservableObject {
    @Published var matches: [Match] = []
    @Published var isLoading = false
    @Published var error: String?
    
    private let apiService = APIService.shared
    
    func fetchMatches() async {
        isLoading = true
        error = nil
        
        do {
            matches = try await apiService.fetchMatches()
            // Filter to only show liked/mutual matches
            matches = matches.filter { match in
                match.status == .liked || match.status == .mutual
            }
        } catch {
            self.error = error.localizedDescription
        }
        
        isLoading = false
    }
}

struct MatchCard: View {
    let match: Match
    
    var body: some View {
        NavigationLink(destination: RoomDetailView(room: match.listing ?? Room.sample)) {
            HStack(spacing: 16) {
                // Room Image
                if let mainImage = match.listing?.mainImage {
                    AsyncImage(url: URL(string: mainImage)) { phase in
                        switch phase {
                        case .success(let image):
                            image
                                .resizable()
                                .aspectRatio(contentMode: .fill)
                        default:
                            Image(systemName: "house.fill")
                                .foregroundColor(.appMutedForeground)
                        }
                    }
                    .frame(width: 80, height: 80)
                    .cornerRadius(12)
                } else {
                    Image(systemName: "house.fill")
                        .font(.system(size: 40))
                        .foregroundColor(.appMutedForeground)
                        .frame(width: 80, height: 80)
                        .background(Color.appCard)
                        .cornerRadius(12)
                }
                
                // Info
                VStack(alignment: .leading, spacing: 6) {
                    Text(match.listing?.title ?? "Room")
                        .font(.headline)
                        .foregroundColor(.white)
                        .lineLimit(1)
                    
                    if let city = match.listing?.city {
                        Text(city)
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                    }
                    
                    HStack(spacing: 4) {
                        Image(systemName: "sparkles")
                            .font(.caption)
                            .foregroundColor(.appPrimary)
                        Text("\(match.compatibilityPercentage)% match")
                            .font(.caption.weight(.semibold))
                            .foregroundColor(.appPrimary)
                    }
                }
                
                Spacer()
                
                Image(systemName: "chevron.right")
                    .font(.caption)
                    .foregroundColor(.appMutedForeground)
            }
            .padding(16)
            .background(Color.appCard)
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

#Preview {
    MyMatchesView()
        .preferredColorScheme(.dark)
}

