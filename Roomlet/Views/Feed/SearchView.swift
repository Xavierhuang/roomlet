//
//  SearchView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct SearchView: View {
    @Environment(\.dismiss) private var dismiss
    @Binding var searchText: String
    @State private var searchQuery: String = ""
    @State private var recentSearches: [String] = []
    @FocusState private var isSearchFocused: Bool
    
    let onSearch: (String) -> Void
    
    init(searchText: Binding<String>, onSearch: @escaping (String) -> Void) {
        self._searchText = searchText
        self.onSearch = onSearch
        _searchQuery = State(initialValue: searchText.wrappedValue)
    }
    
    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // Search bar
                HStack(spacing: 12) {
                    HStack(spacing: 10) {
                        Image(systemName: "magnifyingglass")
                            .font(.body)
                            .foregroundColor(.appMutedForeground)
                        
                        TextField("Search rooms, locations...", text: $searchQuery)
                            .font(.body)
                            .foregroundColor(.white)
                            .focused($isSearchFocused)
                            .onSubmit {
                                performSearch()
                            }
                        
                        if !searchQuery.isEmpty {
                            Button(action: {
                                searchQuery = ""
                            }) {
                                Image(systemName: "xmark.circle.fill")
                                    .font(.caption)
                                    .foregroundColor(.appMutedForeground)
                            }
                        }
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 12)
                    .background(Color.appMuted.opacity(0.5))
                    .cornerRadius(12)
                    .overlay(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                    )
                    
                    Button("Search") {
                        performSearch()
                    }
                    .font(.body.weight(.semibold))
                    .foregroundColor(.appPrimary)
                    .disabled(searchQuery.isEmpty)
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 12)
                
                if searchQuery.isEmpty && recentSearches.isEmpty {
                    // Empty state
                    VStack(spacing: 16) {
                        Image(systemName: "magnifyingglass")
                            .font(.system(size: 48))
                            .foregroundColor(.appMutedForeground)
                        
                        Text("Search for rooms")
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        Text("Find rooms by location, price, or keywords")
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .padding()
                } else if searchQuery.isEmpty {
                    // Recent searches
                    ScrollView {
                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                Text("Recent Searches")
                                    .font(.headline)
                                    .foregroundColor(.white)
                                
                                Spacer()
                                
                                if !recentSearches.isEmpty {
                                    Button("Clear") {
                                        recentSearches = []
                                        UserDefaults.standard.removeObject(forKey: "recentSearches")
                                    }
                                    .font(.subheadline)
                                    .foregroundColor(.appPrimary)
                                }
                            }
                            .padding(.horizontal, 16)
                            .padding(.top, 16)
                            
                            ForEach(recentSearches, id: \.self) { search in
                                Button(action: {
                                    searchQuery = search
                                    performSearch()
                                }) {
                                    HStack {
                                        Image(systemName: "clock")
                                            .font(.caption)
                                            .foregroundColor(.appMutedForeground)
                                        
                                        Text(search)
                                            .font(.body)
                                            .foregroundColor(.white)
                                        
                                        Spacer()
                                        
                                        Image(systemName: "arrow.up.left")
                                            .font(.caption)
                                            .foregroundColor(.appMutedForeground)
                                    }
                                    .padding(.horizontal, 16)
                                    .padding(.vertical, 12)
                                    .background(Color.appCard)
                                    .cornerRadius(12)
                                }
                                .buttonStyle(PlainButtonStyle())
                                .padding(.horizontal, 16)
                            }
                        }
                    }
                } else {
                    // Search suggestions (could be enhanced with API)
                    ScrollView {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("Suggestions")
                                .font(.headline)
                                .foregroundColor(.white)
                                .padding(.horizontal, 16)
                                .padding(.top, 16)
                            
                            // Common search suggestions
                            let suggestions = ["Brooklyn", "Manhattan", "Queens", "Under $1500", "Pet Friendly", "Furnished"]
                            ForEach(suggestions.filter { $0.localizedCaseInsensitiveContains(searchQuery) }, id: \.self) { suggestion in
                                Button(action: {
                                    searchQuery = suggestion
                                    performSearch()
                                }) {
                                    HStack {
                                        Image(systemName: "magnifyingglass")
                                            .font(.caption)
                                            .foregroundColor(.appMutedForeground)
                                        
                                        Text(suggestion)
                                            .font(.body)
                                            .foregroundColor(.white)
                                        
                                        Spacer()
                                    }
                                    .padding(.horizontal, 16)
                                    .padding(.vertical, 12)
                                    .background(Color.appCard)
                                    .cornerRadius(12)
                                }
                                .buttonStyle(PlainButtonStyle())
                                .padding(.horizontal, 16)
                            }
                        }
                    }
                }
            }
            .background(Color.appBackground)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Cancel") {
                        dismiss()
                    }
                    .foregroundColor(.appPrimary)
                }
            }
        }
        .onAppear {
            loadRecentSearches()
            isSearchFocused = true
        }
    }
    
    private func performSearch() {
        guard !searchQuery.trimmingCharacters(in: .whitespaces).isEmpty else { return }
        
        let trimmedQuery = searchQuery.trimmingCharacters(in: .whitespaces)
        searchText = trimmedQuery
        
        // Add to recent searches
        if !recentSearches.contains(trimmedQuery) {
            recentSearches.insert(trimmedQuery, at: 0)
            if recentSearches.count > 10 {
                recentSearches = Array(recentSearches.prefix(10))
            }
            saveRecentSearches()
        }
        
        onSearch(trimmedQuery)
        dismiss()
    }
    
    private func loadRecentSearches() {
        if let data = UserDefaults.standard.data(forKey: "recentSearches"),
           let searches = try? JSONDecoder().decode([String].self, from: data) {
            recentSearches = searches
        }
    }
    
    private func saveRecentSearches() {
        if let data = try? JSONEncoder().encode(recentSearches) {
            UserDefaults.standard.set(data, forKey: "recentSearches")
        }
    }
}

#Preview {
    SearchView(searchText: .constant("")) { _ in }
        .preferredColorScheme(.dark)
}



