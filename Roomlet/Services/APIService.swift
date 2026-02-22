//
//  APIService.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation
import Combine

enum APIError: Error, LocalizedError {
    case invalidURL
    case invalidResponse
    case unauthorized
    case notFound
    case serverError(Int)
    case decodingError(Error)
    case networkError(Error)
    
    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Invalid URL"
        case .invalidResponse:
            return "Invalid response from server"
        case .unauthorized:
            return "Please sign in to continue"
        case .notFound:
            return "Resource not found"
        case .serverError(let code):
            return "Server error: \(code)"
        case .decodingError(let error):
            return "Failed to parse response: \(error.localizedDescription)"
        case .networkError(let error):
            return "Network error: \(error.localizedDescription)"
        }
    }
}

@MainActor
class APIService: ObservableObject {
    static let shared = APIService()
    
    // Backend URL - always use production server
    private let baseURL = "https://roomlet.app/api/v1"
    
    @Published var authToken: String? {
        didSet {
            if let token = authToken {
                UserDefaults.standard.set(token, forKey: "authToken")
            } else {
                UserDefaults.standard.removeObject(forKey: "authToken")
                // Clear user ID when logging out
                currentUserId = nil
            }
        }
    }
    
    @Published var currentUser: User? {
        didSet {
            // Persist user ID when currentUser is set
            if let user = currentUser {
                currentUserId = user.id
            }
        }
    }
    
    // Persisted user ID for use when currentUser is not loaded yet
    @Published var currentUserId: String? {
        didSet {
            if let userId = currentUserId {
                UserDefaults.standard.set(userId, forKey: "currentUserId")
            } else {
                UserDefaults.standard.removeObject(forKey: "currentUserId")
            }
        }
    }
    
    private init() {
        self.authToken = UserDefaults.standard.string(forKey: "authToken")
        self.currentUserId = UserDefaults.standard.string(forKey: "currentUserId")
    }
    
    // MARK: - Generic Request
    
    private func request<T: Decodable>(
        endpoint: String,
        method: String = "GET",
        body: [String: Any]? = nil
    ) async throws -> T {
        guard let url = URL(string: "\(baseURL)\(endpoint)") else {
            throw APIError.invalidURL
        }
        
        // Capture auth token on MainActor to ensure we have the latest value
        let token = await MainActor.run {
            return self.authToken
        }
        
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        
        if let token = token {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
            print("   🔑 Authorization header set (token length: \(token.count))")
        } else {
            print("   ⚠️ No auth token available for request to \(endpoint)")
        }
        
        if let body = body {
            request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        }
        
        // Debug: Print request details
        print("🔵 [API] Request:")
        print("   \(method) \(endpoint)")
        if let token = authToken {
            print("   🔑 Auth token present: \(String(token.prefix(30)))...")
        } else {
            print("   ⚠️ No auth token!")
        }
        if let body = body {
            if let bodyData = try? JSONSerialization.data(withJSONObject: body, options: .prettyPrinted),
               let bodyString = String(data: bodyData, encoding: .utf8) {
                print("   Body: \(bodyString)")
            }
        }
        
        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            
            guard let httpResponse = response as? HTTPURLResponse else {
                throw APIError.invalidResponse
            }
            
            switch httpResponse.statusCode {
            case 200...299:
                // Debug: Print raw response
                let responseString = String(data: data, encoding: .utf8) ?? "<unable to decode as UTF-8>"
                print("🔵 [API] Response for \(endpoint):")
                print("   Status: \(httpResponse.statusCode)")
                print("   Data length: \(data.count) bytes")
                print("   Raw response: \(responseString)")
                
                // Handle empty responses (e.g., for EmptyResponse type or 204 No Content)
                if data.isEmpty {
                    print("   ⚠️ Empty response body")
                    // If expecting EmptyResponse, try to decode empty JSON object
                    if T.self == EmptyResponse.self {
                        print("   ✅ Expecting EmptyResponse, creating empty instance")
                        // EmptyResponse should decode from empty JSON object
                        if let emptyData = "{}".data(using: .utf8) {
                            let decoder = JSONDecoder()
                            do {
                                return try decoder.decode(T.self, from: emptyData)
                            } catch {
                                // If that fails, create an empty instance directly
                                return EmptyResponse() as! T
                            }
                        }
                    }
                    // For other types with empty body, provide helpful error
                    throw APIError.decodingError(NSError(domain: "DecodingError", code: -1, userInfo: [NSLocalizedDescriptionKey: "Empty response body but expected data"]))
                }
                
                // Check if data is valid JSON before decoding
                guard !data.isEmpty else {
                    throw APIError.decodingError(NSError(domain: "DecodingError", code: -1, userInfo: [NSLocalizedDescriptionKey: "Empty response body"]))
                }
                
                let decoder = JSONDecoder()
                do {
                    print("   ✅ Attempting to decode as \(String(describing: T.self))")
                    let decoded = try decoder.decode(T.self, from: data)
                    print("   ✅ Decoding successful")
                    return decoded
                } catch let decodingError {
                    print("   ❌ Decoding failed: \(decodingError)")
                    // Provide more context about the decoding error
                    let errorMessage: String
                    if let nsError = decodingError as NSError? {
                        if nsError.domain == NSCocoaErrorDomain {
                            switch nsError.code {
                            case 3840:
                                // JSON parsing error - invalid JSON
                                errorMessage = "Invalid JSON response from server"
                            case 4864:
                                // Type mismatch
                                errorMessage = "Response format doesn't match expected type"
                            default:
                                errorMessage = "Failed to parse response: \(decodingError.localizedDescription)"
                            }
                        } else {
                            errorMessage = "Failed to parse response: \(decodingError.localizedDescription)"
                        }
                    } else {
                        errorMessage = "Failed to parse response: \(decodingError.localizedDescription)"
                    }
                    throw APIError.decodingError(NSError(domain: "DecodingError", code: -1, userInfo: [NSLocalizedDescriptionKey: errorMessage]))
                }
            case 400:
                // Try to extract error message from response
                if let errorData = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                    var errorMessages: [String] = []
                    
                    // Check for simple error message
                    if let errorMessage = errorData["error"] as? String {
                        errorMessages.append(errorMessage)
                    }
                    
                    // Check for details array (validation errors)
                    if let details = errorData["details"] as? [[String: Any]] {
                        let detailMessages = details.compactMap { detail -> String? in
                            if let message = detail["message"] as? String {
                                return message
                            }
                            return nil
                        }
                        errorMessages.append(contentsOf: detailMessages)
                    } else if let details = errorData["details"] as? [String] {
                        errorMessages.append(contentsOf: details)
                    }
                    
                    let finalMessage = errorMessages.isEmpty 
                        ? "Invalid request. Please check your input." 
                        : errorMessages.joined(separator: ". ")
                    
                    throw APIError.networkError(NSError(domain: "APIError", code: 400, userInfo: [NSLocalizedDescriptionKey: finalMessage]))
                } else {
                    throw APIError.serverError(400)
                }
            case 401:
                // Log 401 error details for debugging
                let responseString = String(data: data, encoding: .utf8) ?? "<unable to decode>"
                print("   ❌ 401 Unauthorized for \(endpoint)")
                print("   Response: \(responseString)")
                print("   Auth token was: \(authToken != nil ? "present (length: \(authToken!.count))" : "MISSING")")
                
                // Try to extract error message from response
                if let errorData = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                   let errorMessage = errorData["error"] as? String {
                    throw APIError.networkError(NSError(domain: "APIError", code: 401, userInfo: [NSLocalizedDescriptionKey: errorMessage]))
                } else {
                throw APIError.unauthorized
                }
            case 404:
                throw APIError.notFound
            case 429:
                // Rate limit exceeded
                if let errorData = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                    var errorMessage = "Too many requests. Please try again later."
                    if let message = errorData["error"] as? String {
                        errorMessage = message
                    }
                    if let retryAfter = errorData["retryAfter"] as? Int {
                        let minutes = retryAfter / 60
                        let seconds = retryAfter % 60
                        if minutes > 0 {
                            errorMessage += " Please wait \(minutes) minute\(minutes > 1 ? "s" : "")."
                        } else if seconds > 0 {
                            errorMessage += " Please wait \(seconds) second\(seconds > 1 ? "s" : "")."
                        }
                    }
                    throw APIError.networkError(NSError(domain: "APIError", code: 429, userInfo: [NSLocalizedDescriptionKey: errorMessage]))
                } else {
                    throw APIError.networkError(NSError(domain: "APIError", code: 429, userInfo: [NSLocalizedDescriptionKey: "Too many requests. Please try again later."]))
                }
            default:
                throw APIError.serverError(httpResponse.statusCode)
            }
        } catch let error as APIError {
            throw error
        } catch {
            throw APIError.networkError(error)
        }
    }
    
    // MARK: - Rooms
    
    func fetchRooms(status: String? = "AVAILABLE", limit: Int = 20) async throws -> [Room] {
        var endpoint = "/rooms?limit=\(limit)"
        if let status = status {
            endpoint += "&status=\(status)"
        }
        return try await request(endpoint: endpoint)
    }
    
    func fetchRoom(id: String) async throws -> Room {
        return try await request(endpoint: "/rooms/\(id)")
    }
    
    func searchRooms(query: String, location: String? = nil) async throws -> [Room] {
        var endpoint = "/rooms?search=\(query.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? query)"
        if let location = location {
            endpoint += "&location=\(location.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? location)"
        }
        return try await request(endpoint: endpoint)
    }
    
    func createRoom(roomData: [String: Any]) async throws -> Room {
        return try await request(
            endpoint: "/rooms",
            method: "POST",
            body: roomData
        )
    }
    
    func fetchMyRooms() async throws -> [Room] {
        return try await request(endpoint: "/rooms?myRooms=true")
    }
    
    func deleteRoom(id: String) async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/rooms/\(id)",
            method: "DELETE"
        )
    }
    
    func updateRoom(id: String, updates: [String: Any]) async throws -> Room {
        return try await request(
            endpoint: "/rooms/\(id)",
            method: "PATCH",
            body: updates
        )
    }
    
    // MARK: - File Upload
    
    struct UploadResponse: Codable {
        let fileId: String
        let attachmentId: String? // For room images, this will be the Attachment record ID
        let url: String
        let originalFilename: String?
        let size: Int?
        let mimeType: String?
    }
    
    func uploadImage(imageData: Data, filename: String, type: String = "attachment") async throws -> UploadResponse {
        guard let url = URL(string: "\(baseURL)/upload") else {
            throw APIError.invalidURL
        }
        
        let token = await MainActor.run {
            return self.authToken
        }
        
        guard let token = token else {
            throw APIError.unauthorized
        }
        
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        
        // Create multipart form data
        let boundary = UUID().uuidString
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        
        var body = Data()
        
        // Add file
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"file\"; filename=\"\(filename)\"\r\n".data(using: .utf8)!)
        body.append("Content-Type: image/jpeg\r\n\r\n".data(using: .utf8)!)
        body.append(imageData)
        body.append("\r\n".data(using: .utf8)!)
        
        // Add type
        body.append("--\(boundary)\r\n".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"type\"\r\n\r\n".data(using: .utf8)!)
        body.append("\(type)\r\n".data(using: .utf8)!)
        
        body.append("--\(boundary)--\r\n".data(using: .utf8)!)
        
        request.httpBody = body
        
        let (data, response) = try await URLSession.shared.data(for: request)
        
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        
        guard (200...299).contains(httpResponse.statusCode) else {
            if let errorData = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let errorMessage = errorData["error"] as? String {
                throw APIError.networkError(NSError(domain: "APIError", code: httpResponse.statusCode, userInfo: [NSLocalizedDescriptionKey: errorMessage]))
            }
            throw APIError.serverError(httpResponse.statusCode)
        }
        
        let decoder = JSONDecoder()
        return try decoder.decode(UploadResponse.self, from: data)
    }
    
    // MARK: - Messages
    
    func fetchConversations() async throws -> ConversationsResponse {
        return try await request(endpoint: "/messages/conversations")
    }
    
    func fetchMessages(roomId: String) async throws -> [Message] {
        return try await request(endpoint: "/rooms/\(roomId)/messages")
    }
    
    func sendMessage(roomId: String, content: String) async throws -> Message {
        return try await request(
            endpoint: "/rooms/\(roomId)/messages",
            method: "POST",
            body: ["content": content]
        )
    }
    
    func markMessagesAsRead(roomId: String) async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/messages/room/\(roomId)/read",
            method: "PATCH"
        )
    }
    
    // MARK: - Matching
    
    func fetchMatches() async throws -> [Match] {
        return try await request(endpoint: "/matching/matches")
    }
    
    func swipeOnListing(listingId: String, action: String) async throws -> Match {
        return try await request(
            endpoint: "/matching/matches",
            method: "POST",
            body: ["listingId": listingId, "action": action]
        )
    }
    
    func fetchUserProfile() async throws -> UserProfile {
        return try await request(endpoint: "/matching/profile")
    }
    
    func updateUserProfile(_ profile: [String: Any]) async throws -> UserProfile {
        return try await request(
            endpoint: "/matching/profile",
            method: "POST",
            body: profile
        )
    }
    
    // MARK: - User
    
    func fetchCurrentUser() async throws -> User {
        let user: User = try await request(endpoint: "/users/me")
        self.currentUser = user
        return user
    }
    
    func updateProfile(name: String?, bio: String?, birthdate: Date? = nil, instagramUrl: String? = nil, avatarUrl: String? = nil) async throws -> User {
        var body: [String: Any] = [:]
        if let name = name { body["name"] = name }
        if let bio = bio { body["bio"] = bio }
        if let birthdate = birthdate {
            let formatter = ISO8601DateFormatter()
            formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            body["birthdate"] = formatter.string(from: birthdate)
        }
        if let instagramUrl = instagramUrl { body["instagramUrl"] = instagramUrl }
        if let avatarUrl = avatarUrl { body["avatarUrl"] = avatarUrl }
        
        return try await request(
            endpoint: "/users/me",
            method: "PUT",
            body: body
        )
    }
    
    func updateIDDocument(idDocumentUrl: String, idDocumentType: String) async throws -> User {
        let body: [String: Any] = [
            "idDocumentUrl": idDocumentUrl,
            "idDocumentType": idDocumentType
        ]
        
        return try await request(
            endpoint: "/users/me",
            method: "PUT",
            body: body
        )
    }
    
    func updateMatchingProfile(
        age: Int?,
        occupation: String?,
        bio: String?,
        budgetMin: Int?,
        budgetMax: Int?,
        moveInDate: String?,
        tags: [String]
    ) async throws {
        var body: [String: Any] = [:]
        if let age = age { body["age"] = age }
        if let occupation = occupation { body["occupation"] = occupation }
        if let bio = bio { body["bio"] = bio }
        
        // Build housingNeeds JSON
        var housingNeeds: [String: Any] = [:]
        if let budgetMin = budgetMin, let budgetMax = budgetMax {
            housingNeeds["budget"] = ["min": budgetMin, "max": budgetMax]
        }
        // Only include moveInDate if it's not "Not set" or empty
        if let moveInDate = moveInDate, !moveInDate.isEmpty && moveInDate != "Not set" {
            housingNeeds["moveInDate"] = moveInDate
        }
        if !housingNeeds.isEmpty {
            body["housingNeeds"] = housingNeeds
        }
        
        // Build preferences JSON with tags
        var preferences: [String: Any] = [:]
        if !tags.isEmpty {
            preferences["tags"] = tags
        }
        if !preferences.isEmpty {
            body["preferences"] = preferences
        }
        
        // Build lifestyleVector (simplified - in production this would be more complex)
        var lifestyleVector: [String: Any] = [:]
        if !tags.isEmpty {
            lifestyleVector["interests"] = tags
        }
        if !lifestyleVector.isEmpty {
            body["lifestyleVector"] = lifestyleVector
        }
        
        let _: EmptyResponse = try await request(
            endpoint: "/matching/profile",
            method: "POST",
            body: body
        )
    }
    
    // MARK: - Auth
    
    func signIn(email: String, password: String) async throws -> AuthResponse {
        let response: AuthResponse = try await request(
            endpoint: "/auth/mobile-signin",
            method: "POST",
            body: ["email": email, "password": password]
        )
        self.authToken = response.token
        self.currentUser = response.user
        return response
    }
    
    func signUp(email: String, password: String, name: String, role: String, phone: String? = nil) async throws -> AuthResponse {
        var body: [String: Any] = [
            "email": email,
            "password": password,
            "name": name,
            "role": role
        ]
        // Include phone if provided, or send empty string for optional field
        body["phone"] = phone ?? ""
        
        let response: AuthResponse = try await request(
            endpoint: "/auth/signup",
            method: "POST",
            body: body
        )
        self.authToken = response.token
        self.currentUser = response.user
        return response
    }
    
    func signOut() {
        authToken = nil
        currentUser = nil
        currentUserId = nil
    }
    
    // MARK: - Device Registration (Push Notifications)
    
    func registerDeviceToken(_ token: String) async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/devices/register",
            method: "POST",
            body: ["token": token, "platform": "ios"]
        )
    }
    
    // MARK: - Saved Rooms
    
    func fetchSavedRooms() async throws -> [Room] {
        return try await request(endpoint: "/rooms/saved")
    }
    
    func saveRoom(roomId: String) async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/rooms/saved",
            method: "POST",
            body: ["roomId": roomId]
        )
    }
    
    func unsaveRoom(roomId: String) async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/rooms/saved?roomId=\(roomId)",
            method: "DELETE"
        )
    }
    
    // MARK: - Profile Views
    
    func fetchProfileViewers() async throws -> [ProfileViewer] {
        return try await request(endpoint: "/users/views")
    }
    
    func recordProfileView(viewedUserId: String) async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/users/views",
            method: "POST",
            body: ["viewedUserId": viewedUserId]
        )
    }
    
    // MARK: - Account Management
    
    func deleteAccount() async throws {
        let _: EmptyResponse = try await request(
            endpoint: "/users/me",
            method: "DELETE"
        )
        // Clear local data after successful deletion
        signOut()
    }
    
    // MARK: - User Reports
    
    func reportUser(userId: String, reason: String, description: String?) async throws -> ReportResponse {
        return try await request(
            endpoint: "/users/\(userId)/report",
            method: "POST",
            body: [
                "reason": reason,
                "description": description ?? ""
            ]
        )
    }
    
    // MARK: - Verification
    
    func submitVerification() async throws -> VerificationResponse {
        return try await request(
            endpoint: "/users/verify",
            method: "POST",
            body: [:]
        )
    }
    
    // MARK: - User Blocking
    
    func blockUser(userId: String) async throws -> EmptyResponse {
        return try await request(
            endpoint: "/users/\(userId)/block",
            method: "POST"
        )
    }
    
    func unblockUser(userId: String) async throws -> EmptyResponse {
        return try await request(
            endpoint: "/users/\(userId)/block",
            method: "DELETE"
        )
    }
    
    func checkBlockStatus(userId: String) async throws -> BlockStatusResponse {
        return try await request(
            endpoint: "/users/\(userId)/block",
            method: "GET"
        )
    }
    
    func fetchBlockedUsers() async throws -> [BlockedUser] {
        let response: BlockedUsersResponse = try await request(
            endpoint: "/users/blocks",
            method: "GET"
        )
        return response.blocks
    }
}

// MARK: - Response Types

struct ConversationsResponse: Codable {
    let conversations: [ConversationData]
    
    struct ConversationData: Codable, Identifiable {
        let roomId: String
        let room: Room?
        let otherUser: User?
        let lastMessage: Message?
        let unreadCount: Int
        
        var id: String { roomId }
    }
}

struct AuthResponse: Codable {
    let token: String
    let user: User
}

struct VerificationResponse: Codable {
    let message: String
    let status: String
}

struct UserProfile: Codable {
    let id: String
    let userId: String
    let age: Int?
    let occupation: String?
    let bio: String?
    let onboardingCompleted: Bool
    let lifestyleVector: [String: AnyCodable]?
    let housingNeeds: [String: AnyCodable]?
    let preferences: [String: AnyCodable]?
    
    enum CodingKeys: String, CodingKey {
        case id, userId, age, occupation, bio, onboardingCompleted
        case lifestyleVector, housingNeeds, preferences
    }
}

// Helper to decode Any JSON values
struct AnyCodable: Codable {
    let value: Any
    
    init(_ value: Any) {
        self.value = value
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        
        if let bool = try? container.decode(Bool.self) {
            value = bool
        } else if let int = try? container.decode(Int.self) {
            value = int
        } else if let double = try? container.decode(Double.self) {
            value = double
        } else if let string = try? container.decode(String.self) {
            value = string
        } else if let array = try? container.decode([AnyCodable].self) {
            value = array.map { $0.value }
        } else if let dict = try? container.decode([String: AnyCodable].self) {
            value = dict.mapValues { $0.value }
        } else {
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "AnyCodable value cannot be decoded")
        }
    }
    
    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        
        switch value {
        case let bool as Bool:
            try container.encode(bool)
        case let int as Int:
            try container.encode(int)
        case let double as Double:
            try container.encode(double)
        case let string as String:
            try container.encode(string)
        case let array as [Any]:
            try container.encode(array.map { AnyCodable($0) })
        case let dict as [String: Any]:
            try container.encode(dict.mapValues { AnyCodable($0) })
        default:
            throw EncodingError.invalidValue(value, EncodingError.Context(codingPath: container.codingPath, debugDescription: "AnyCodable value cannot be encoded"))
        }
    }
}

struct EmptyResponse: Codable {}

struct ProfileViewer: Codable, Identifiable {
    let id: String
    let user: User
    let viewedAt: String
}

struct ReportResponse: Codable {
    let message: String
    let reportId: String
}

struct BlockStatusResponse: Codable {
    let isBlocked: Bool
}

struct BlockedUsersResponse: Codable {
    let blocks: [BlockedUser]
}

struct BlockedUser: Codable, Identifiable {
    let id: String
    let blockedUser: User
    let createdAt: String
}




