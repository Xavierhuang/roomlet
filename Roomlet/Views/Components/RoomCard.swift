//
//  RoomCard.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct RoomCard: View {
    let room: Room
    
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            // Image
            ZStack(alignment: .topTrailing) {
                // Room image
                Group {
                    if let imageName = room.mainImage, !imageName.hasPrefix("http") {
                        // Local asset from Assets.xcassets
                        Image(imageName)
                            .resizable()
                            .aspectRatio(contentMode: .fill)
                    } else if let imageUrl = room.mainImage, let url = URL(string: imageUrl) {
                        // Remote URL
                        AsyncImage(url: url) { phase in
                            switch phase {
                            case .empty:
                                Rectangle()
                                    .fill(LinearGradient.cardGradient)
                                    .overlay(
                                        Image(systemName: "house.fill")
                                            .font(.largeTitle)
                                            .foregroundColor(.appMutedForeground)
                                    )
                            case .success(let image):
                                image
                                    .resizable()
                                    .aspectRatio(contentMode: .fill)
                            case .failure:
                                Rectangle()
                                    .fill(LinearGradient.cardGradient)
                                    .overlay(
                                        Image(systemName: "house.fill")
                                            .font(.largeTitle)
                                            .foregroundColor(.appMutedForeground)
                                    )
                            @unknown default:
                                Rectangle()
                                    .fill(Color.appMuted)
                            }
                        }
                    } else {
                        // Fallback
                        Rectangle()
                            .fill(LinearGradient.cardGradient)
                            .overlay(
                                Image(systemName: "house.fill")
                                    .font(.largeTitle)
                                    .foregroundColor(.appMutedForeground)
                            )
                    }
                }
                .frame(height: 200)
                .clipped()
                
                // Verified badge
                if room.owner?.isVerified == true {
                    HStack(spacing: 4) {
                        Image(systemName: "sparkles")
                            .font(.caption2)
                        Text("Verified")
                            .font(.caption.weight(.semibold))
                    }
                    .foregroundColor(.black)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color.appSecondary)
                    .cornerRadius(20)
                    .padding(12)
                }
                
                // Price tag
                VStack {
                    Spacer()
                    HStack {
                        Text(room.formattedPrice)
                            .font(.subheadline.weight(.bold))
                            .foregroundColor(.white)
                        Text("/mo")
                            .font(.caption)
                            .foregroundColor(.white.opacity(0.8))
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(LinearGradient.pinkGradient)
                    .cornerRadius(20)
                    .padding(12)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            
            // Content
            VStack(alignment: .leading, spacing: 8) {
                // Title
                Text(room.title)
                    .font(.headline)
                    .foregroundColor(.white)
                    .lineLimit(1)
                
                // Location
                HStack(spacing: 4) {
                    Image(systemName: "mappin")
                        .font(.caption)
                        .foregroundColor(.appPrimary)
                    Text(room.locationString)
                        .font(.subheadline)
                        .foregroundColor(.appMutedForeground)
                }
                
                // Tags
                HStack(spacing: 8) {
                    if room.petFriendly {
                        RoomTagView(label: "Pet Friendly", color: .tagAmber)
                    }
                    if room.furnished {
                        RoomTagView(label: "Furnished", color: .tagGreen)
                    }
                    if room.utilitiesIncluded {
                        RoomTagView(label: "Utilities Incl.", color: .tagPurple)
                    }
                }
            }
            .padding(16)
        }
        .background(Color.appCard)
        .cornerRadius(16)
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
        )
    }
}

struct RoomTagView: View {
    let label: String
    let color: Color
    
    var body: some View {
        Text(label)
            .font(.caption.weight(.medium))
            .foregroundColor(color)
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(color.opacity(0.2))
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(color.opacity(0.3), lineWidth: 1)
            )
    }
}

#Preview {
    RoomCard(room: Room.sample)
        .padding()
        .background(Color.appBackground)
}




