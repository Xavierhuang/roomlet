//
//  SplashView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct SplashView: View {
    @State private var logoScale: CGFloat = 0.5
    @State private var logoOpacity: Double = 0
    @State private var textOpacity: Double = 0
    @State private var gradientOpacity: Double = 0.1
    @Binding var isActive: Bool
    
    var body: some View {
        ZStack {
            // Animated gradient background
            LinearGradient(
                colors: [
                    Color.appBackground,
                    Color(red: 0.08, green: 0.08, blue: 0.12),
                    Color.appBackground
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()
            
            // Animated gradient overlay with pulsing effect
            LinearGradient(
                colors: [
                    Color.appPrimary.opacity(gradientOpacity),
                    Color.appSecondary.opacity(gradientOpacity * 0.7)
                ],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()
            .animation(
                Animation.easeInOut(duration: 2)
                    .repeatForever(autoreverses: true),
                value: gradientOpacity
            )
            
            VStack(spacing: 24) {
                Spacer()
                
                // Logo/Icon Container
                ZStack {
                    // Glowing background circle
                    Circle()
                        .fill(
                            LinearGradient(
                                colors: [
                                    Color.appPrimary.opacity(0.3),
                                    Color.appSecondary.opacity(0.2)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .frame(width: 140, height: 140)
                        .blur(radius: 20)
                        .opacity(logoOpacity)
                    
                    // Main logo circle
                    Circle()
                        .fill(
                            LinearGradient(
                                colors: [
                                    Color.appPrimary,
                                    Color(red: 1.0, green: 0.35, blue: 0.45)
                                ],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            )
                        )
                        .frame(width: 120, height: 120)
                        .overlay(
                            // House icon
                            Image(systemName: "house.fill")
                                .font(.system(size: 50, weight: .medium))
                                .foregroundColor(.white)
                        )
                        .shadow(color: Color.appPrimary.opacity(0.5), radius: 20, x: 0, y: 10)
                }
                .scaleEffect(logoScale)
                .opacity(logoOpacity)
                
                // App Name
                Text("Roomlet")
                    .font(.system(size: 42, weight: .bold, design: .rounded))
                    .foregroundStyle(
                        LinearGradient(
                            colors: [
                                Color.appPrimary,
                                Color.appSecondary
                            ],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .opacity(textOpacity)
                    .shadow(color: Color.appPrimary.opacity(0.3), radius: 10, x: 0, y: 5)
                
                // Tagline
                Text("Find Your Perfect Roommate")
                    .font(.system(size: 16, weight: .medium))
                    .foregroundColor(.appMutedForeground)
                    .opacity(textOpacity)
                
                Spacer()
                
                // Loading indicator
                HStack(spacing: 8) {
                    ForEach(0..<3) { index in
                        Circle()
                            .fill(Color.appPrimary)
                            .frame(width: 8, height: 8)
                            .opacity(0.3)
                            .scaleEffect(logoOpacity > 0.5 ? 1.0 : 0.5)
                            .animation(
                                Animation.easeInOut(duration: 0.6)
                                    .repeatForever()
                                    .delay(Double(index) * 0.2),
                                value: logoOpacity
                            )
                    }
                }
                .padding(.bottom, 60)
                .opacity(textOpacity)
            }
        }
        .onAppear {
            // Start animations
            withAnimation(.spring(response: 0.8, dampingFraction: 0.6)) {
                logoScale = 1.0
                logoOpacity = 1.0
            }
            
            withAnimation(.easeIn(duration: 0.6).delay(0.3)) {
                textOpacity = 1.0
            }
            
            withAnimation(.easeInOut(duration: 2).repeatForever(autoreverses: true)) {
                gradientOpacity = 0.2
            }
            
            // Fetch current user if logged in (to populate currentUserId)
            Task {
                if APIService.shared.authToken != nil {
                    _ = try? await APIService.shared.fetchCurrentUser()
                }
            }
            
            // Transition to main app after delay
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) {
                withAnimation(.easeOut(duration: 0.5)) {
                    isActive = false
                }
            }
        }
    }
}

#Preview {
    SplashView(isActive: .constant(true))
        .preferredColorScheme(.dark)
}
