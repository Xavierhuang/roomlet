//
//  User.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation

struct User: Identifiable, Codable {
    let id: String
    let name: String?
    let email: String?
    let phone: String?
    let role: UserRole?
    let bio: String?
    let avatarUrl: String?
    let birthdate: String?
    let rating: Double?
    let ratingCount: Int?
    let verificationStatus: VerificationStatus?
    let createdAt: String?
    
    enum CodingKeys: String, CodingKey {
        case id, name, email, phone, role, bio, avatarUrl, birthdate
        case rating, ratingCount, verificationStatus, createdAt
    }
    
    var birthdateDate: Date? {
        guard let birthdate = birthdate else { return nil }
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        // Try with fractional seconds first, then without
        if let date = formatter.date(from: birthdate) {
            return date
        }
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: birthdate)
    }
    
    var displayName: String {
        name ?? "User"
    }
    
    var isVerified: Bool {
        verificationStatus == .verified
    }
    
    var initials: String {
        guard let name = name, !name.isEmpty else { return "U" }
        let components = name.components(separatedBy: " ")
        if components.count > 1 {
            return String(components[0].prefix(1) + components[1].prefix(1)).uppercased()
        }
        return String(name.prefix(2)).uppercased()
    }
}

enum UserRole: String, Codable {
    case owner = "OWNER"
    case renter = "RENTER"
    case admin = "ADMIN"
}

enum VerificationStatus: String, Codable {
    case pending = "PENDING"
    case verified = "VERIFIED"
    case rejected = "REJECTED"
}

// MARK: - Sample Data
extension User {
    static let sample = User(
        id: "1",
        name: "Sam Wilson",
        email: "sam@example.com",
        phone: nil,
        role: .renter,
        bio: "Creative director looking for my NYC soulmate (apartment edition)",
        avatarUrl: nil,
        birthdate: nil,
        rating: 4.8,
        ratingCount: 12,
        verificationStatus: .verified,
        createdAt: nil
    )
    
    static let samples: [User] = [
        sample,
        User(
            id: "2",
            name: "Maya Chen",
            email: "maya@example.com",
            phone: nil,
            role: .renter,
            bio: "Film student @ NYU. Looking for someone chill who doesn't mind my weird movie posters.",
            avatarUrl: nil,
            birthdate: nil,
            rating: 4.5,
            ratingCount: 8,
            verificationStatus: .verified,
            createdAt: nil
        ),
        User(
            id: "3",
            name: "Jordan Kim",
            email: "jordan@example.com",
            phone: nil,
            role: .renter,
            bio: "Software engineer working remotely. Clean, quiet, and always down for a coffee run.",
            avatarUrl: nil,
            birthdate: nil,
            rating: 4.9,
            ratingCount: 15,
            verificationStatus: .verified,
            createdAt: nil
        )
    ]
}








