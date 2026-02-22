//
//  CachedAsyncImage.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/9/25.
//

import SwiftUI

struct CachedAsyncImage<Content: View, Placeholder: View>: View {
    let url: URL?
    let content: (Image) -> Content
    let placeholder: () -> Placeholder
    @State private var refreshKey: String = UUID().uuidString
    
    init(
        url: URL?,
        @ViewBuilder content: @escaping (Image) -> Content,
        @ViewBuilder placeholder: @escaping () -> Placeholder
    ) {
        self.url = url
        self.content = content
        self.placeholder = placeholder
    }
    
    var body: some View {
        if let url = url {
            AsyncImage(url: cacheBustedURL(url)) { phase in
                switch phase {
                case .empty:
                    placeholder()
                case .success(let image):
                    content(image)
                case .failure:
                    placeholder()
                @unknown default:
                    placeholder()
                }
            }
            .id("\(url.absoluteString)-\(refreshKey)") // Force refresh when URL or refreshKey changes
            .onChange(of: url.absoluteString) { oldValue, newValue in
                // When URL changes, update refresh key to force reload
                if oldValue != newValue {
                    refreshKey = UUID().uuidString
                }
            }
        } else {
            placeholder()
        }
    }
    
    private func cacheBustedURL(_ url: URL) -> URL {
        // Add cache-busting query parameter
        guard var components = URLComponents(url: url, resolvingAgainstBaseURL: false) else {
            return url
        }
        
        // Remove existing cache-busting parameter if present
        components.queryItems = components.queryItems?.filter { $0.name != "cb" } ?? []
        
        // Add refresh key as cache-busting parameter
        components.queryItems = (components.queryItems ?? []) + [URLQueryItem(name: "cb", value: refreshKey)]
        
        return components.url ?? url
    }
}

// Convenience initializer for simple use cases
extension CachedAsyncImage where Content == Image, Placeholder == Color {
    init(url: URL?) {
        self.init(
            url: url,
            content: { $0 },
            placeholder: { Color.clear }
        )
    }
}

