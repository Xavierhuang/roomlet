//
//  Theme.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

// MARK: - App Colors
extension Color {
    static let appBackground = Color(red: 0.04, green: 0.04, blue: 0.04)
    static let appCard = Color(red: 0.08, green: 0.08, blue: 0.08)
    static let appBorder = Color(red: 0.18, green: 0.18, blue: 0.18)
    static let appMuted = Color(red: 0.15, green: 0.15, blue: 0.15)
    static let appMutedForeground = Color(red: 0.65, green: 0.65, blue: 0.65)
    
    // Primary pink
    static let appPrimary = Color(red: 1.0, green: 0.42, blue: 0.62)
    
    // Secondary lime green
    static let appSecondary = Color(red: 0.71, green: 1.0, blue: 0.22)
    
    // Tag colors
    static let tagPink = Color(red: 1.0, green: 0.42, blue: 0.62)
    static let tagGreen = Color(red: 0.71, green: 1.0, blue: 0.22)
    static let tagAmber = Color(red: 1.0, green: 0.69, blue: 0.25)
    static let tagPurple = Color(red: 0.68, green: 0.51, blue: 1.0)
    static let tagCoral = Color(red: 1.0, green: 0.55, blue: 0.41)
}

// MARK: - Gradients
extension LinearGradient {
    static let pinkGradient = LinearGradient(
        colors: [Color(red: 1.0, green: 0.42, blue: 0.62), Color(red: 1.0, green: 0.35, blue: 0.45)],
        startPoint: .leading,
        endPoint: .trailing
    )
    
    static let greenGradient = LinearGradient(
        colors: [Color(red: 0.71, green: 1.0, blue: 0.22), Color(red: 0.47, green: 0.87, blue: 0.31)],
        startPoint: .leading,
        endPoint: .trailing
    )
    
    static let cardGradient = LinearGradient(
        colors: [Color(red: 0.1, green: 0.1, blue: 0.1), Color(red: 0.06, green: 0.06, blue: 0.06)],
        startPoint: .top,
        endPoint: .bottom
    )
    
    static let purpleToBlue = LinearGradient(
        colors: [Color.purple, Color.blue],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )
    
    static let purpleToPink = LinearGradient(
        colors: [Color.purple, Color.pink],
        startPoint: .topLeading,
        endPoint: .bottomTrailing
    )
}

// MARK: - View Modifiers

struct CardStyle: ViewModifier {
    func body(content: Content) -> some View {
        content
            .background(Color.appCard)
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
    }
}

struct PrimaryButtonStyle: ViewModifier {
    func body(content: Content) -> some View {
        content
            .font(.headline)
            .foregroundColor(.white)
            .frame(maxWidth: .infinity)
            .frame(height: 52)
            .background(LinearGradient.pinkGradient)
            .cornerRadius(26)
    }
}

struct SecondaryButtonStyle: ViewModifier {
    func body(content: Content) -> some View {
        content
            .font(.headline)
            .foregroundColor(.appPrimary)
            .frame(maxWidth: .infinity)
            .frame(height: 52)
            .background(Color.appCard)
            .cornerRadius(26)
            .overlay(
                RoundedRectangle(cornerRadius: 26)
                    .stroke(Color.appPrimary.opacity(0.5), lineWidth: 1)
            )
    }
}

struct TagStyle: ViewModifier {
    let color: Color
    
    func body(content: Content) -> some View {
        content
            .font(.subheadline.weight(.medium))
            .foregroundColor(color)
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .background(color.opacity(0.2))
            .cornerRadius(20)
            .overlay(
                RoundedRectangle(cornerRadius: 20)
                    .stroke(color.opacity(0.3), lineWidth: 1)
            )
    }
}

extension View {
    func cardStyle() -> some View {
        modifier(CardStyle())
    }
    
    func primaryButtonStyle() -> some View {
        modifier(PrimaryButtonStyle())
    }
    
    func secondaryButtonStyle() -> some View {
        modifier(SecondaryButtonStyle())
    }
    
    func tagStyle(color: Color) -> some View {
        modifier(TagStyle(color: color))
    }
}

// MARK: - Custom Components

struct GradientButton: View {
    let title: String
    let icon: String?
    let action: () -> Void
    
    init(_ title: String, icon: String? = nil, action: @escaping () -> Void) {
        self.title = title
        self.icon = icon
        self.action = action
    }
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                if let icon = icon {
                    Image(systemName: icon)
                }
                Text(title)
            }
            .primaryButtonStyle()
        }
    }
}

struct OutlineButton: View {
    let title: String
    let icon: String?
    let action: () -> Void
    
    init(_ title: String, icon: String? = nil, action: @escaping () -> Void) {
        self.title = title
        self.icon = icon
        self.action = action
    }
    
    var body: some View {
        Button(action: action) {
            HStack(spacing: 8) {
                if let icon = icon {
                    Image(systemName: icon)
                }
                Text(title)
            }
            .secondaryButtonStyle()
        }
    }
}

struct TagView: View {
    let label: String
    let icon: String
    let color: Color
    
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.caption)
            Text(label)
        }
        .tagStyle(color: color)
    }
}




