//
//  Match.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation

struct Match: Identifiable, Codable {
    let id: String
    let userId: String
    let listingId: String
    let overallScore: Double
    let status: MatchStatus
    let listing: Room?
    let user: User?
    let createdAt: String?
    
    var compatibilityPercentage: Int {
        Int(overallScore)
    }
}

enum MatchStatus: String, Codable {
    case pending = "PENDING"
    case liked = "LIKED"
    case passed = "PASSED"
    case mutual = "MUTUAL"
    case scheduled = "SCHEDULED"
    case met = "MET"
    case movedIn = "MOVED_IN"
}

// Roommate profile for matching
struct RoommateProfile: Identifiable {
    let id: String
    let user: User
    let age: Int
    let occupation: String
    let bio: String
    let photo: String?
    let budget: BudgetRange
    let moveInDate: String
    let isVerified: Bool
    let tags: [ProfileTag]
    let socialLinks: SocialLinks
    
    struct BudgetRange {
        let min: Int
        let max: Int
        
        var formatted: String {
            "$\(min.formatted()) - \(max.formatted())"
        }
    }
    
    struct SocialLinks {
        let instagram: Bool
        let spotify: Bool
    }
}

struct ProfileTag: Identifiable {
    let id = UUID()
    let label: String
    let icon: String
    let color: TagColor
    
    enum TagColor {
        case pink, green, amber, purple, coral
    }
}

// MARK: - Sample Data
extension RoommateProfile {
    static let samples: [RoommateProfile] = [
        RoommateProfile(
            id: "1",
            user: User.samples[1],
            age: 24,
            occupation: "Film Student",
            bio: "Film student @ NYU. Looking for someone chill who doesn't mind my weird movie posters and late-night editing sessions.",
            photo: nil as String?,
            budget: BudgetRange(min: 1200, max: 1600),
            moveInDate: "ASAP",
            isVerified: true,
            tags: [
                ProfileTag(label: "Film Nerd", icon: "film", color: .pink),
                ProfileTag(label: "Night Owl", icon: "moon", color: .green),
                ProfileTag(label: "Music", icon: "music.note", color: .amber),
                ProfileTag(label: "Coffee Addict", icon: "cup.and.saucer", color: .pink)
            ],
            socialLinks: SocialLinks(instagram: true, spotify: true)
        ),
        RoommateProfile(
            id: "2",
            user: User.samples[2],
            age: 26,
            occupation: "Software Engineer",
            bio: "Software engineer working remotely. Clean, quiet, and always down for a coffee run or weekend hike.",
            photo: nil as String?,
            budget: BudgetRange(min: 1400, max: 1800),
            moveInDate: "Feb 1",
            isVerified: true,
            tags: [
                ProfileTag(label: "Remote Work", icon: "laptopcomputer", color: .green),
                ProfileTag(label: "Early Bird", icon: "sunrise", color: .amber),
                ProfileTag(label: "Music", icon: "music.note", color: .purple)
            ],
            socialLinks: SocialLinks(instagram: true, spotify: false)
        ),
        RoommateProfile(
            id: "3",
            user: User(
                id: "4",
                name: "Aria Martinez",
                email: nil,
                phone: nil,
                role: .renter,
                bio: "Graphic designer with a plant obsession.",
                avatarUrl: nil,
                birthdate: nil,
                rating: 4.7,
                ratingCount: 6,
                verificationStatus: .pending,
                createdAt: nil
            ),
            age: 23,
            occupation: "Graphic Designer",
            bio: "Graphic designer with a plant obsession. Looking for a creative roommate who appreciates good aesthetics.",
            photo: nil as String?,
            budget: BudgetRange(min: 1300, max: 1700),
            moveInDate: "Flexible",
            isVerified: false,
            tags: [
                ProfileTag(label: "Creative", icon: "paintbrush", color: .coral),
                ProfileTag(label: "Plant Parent", icon: "leaf", color: .green),
                ProfileTag(label: "Night Owl", icon: "moon", color: .purple)
            ],
            socialLinks: SocialLinks(instagram: true, spotify: true)
        )
    ]
}




