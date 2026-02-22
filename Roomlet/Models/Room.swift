//
//  Room.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import Foundation

struct Room: Identifiable, Codable {
    let id: String
    let title: String
    let description: String
    let price: Double
    let address: String?
    let city: String?
    let state: String?
    let zipCode: String?
    let bedrooms: Int
    let bathrooms: Double
    let squareFeet: Int?
    
    // Computed properties to ensure safe numeric values
    var safeBedrooms: Int {
        max(bedrooms, 0)
    }
    
    var safeBathrooms: Double {
        guard !bathrooms.isNaN && !bathrooms.isInfinite && bathrooms >= 0 else {
            return 0
        }
        return bathrooms
    }
    
    var safeSquareFeet: Int? {
        guard let sqft = squareFeet, sqft >= 0 else {
            return nil
        }
        return sqft
    }
    let propertyType: String?
    let amenities: [String]?
    let images: [String]?
    let availableFrom: String?
    let availableUntil: String?
    let leaseDuration: String?
    let utilitiesIncluded: Bool
    let petFriendly: Bool
    let smokingAllowed: Bool
    let furnished: Bool
    let status: RoomStatus
    let owner: User?
    let createdAt: String?
    let updatedAt: String?
    
    enum CodingKeys: String, CodingKey {
        case id, title, description, price, address, city, state, zipCode
        case bedrooms, bathrooms, squareFeet, propertyType, amenities, images
        case availableFrom, availableUntil, leaseDuration
        case utilitiesIncluded, petFriendly, smokingAllowed, furnished
        case status, owner, createdAt, updatedAt
    }
    
    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        title = try container.decode(String.self, forKey: .title)
        description = try container.decode(String.self, forKey: .description)
        
        // Validate price
        let rawPrice = try container.decode(Double.self, forKey: .price)
        price = (rawPrice.isNaN || rawPrice.isInfinite || rawPrice < 0) ? 0 : rawPrice
        
        address = try container.decodeIfPresent(String.self, forKey: .address)
        city = try container.decodeIfPresent(String.self, forKey: .city)
        state = try container.decodeIfPresent(String.self, forKey: .state)
        zipCode = try container.decodeIfPresent(String.self, forKey: .zipCode)
        
        // Validate bedrooms
        let rawBedrooms = try container.decode(Int.self, forKey: .bedrooms)
        bedrooms = max(rawBedrooms, 0)
        
        // Validate bathrooms
        let rawBathrooms = try container.decode(Double.self, forKey: .bathrooms)
        bathrooms = (rawBathrooms.isNaN || rawBathrooms.isInfinite || rawBathrooms < 0) ? 0 : rawBathrooms
        
        // Validate squareFeet
        if let rawSquareFeet = try container.decodeIfPresent(Int.self, forKey: .squareFeet) {
            squareFeet = max(rawSquareFeet, 0)
        } else {
            squareFeet = nil
        }
        
        propertyType = try container.decodeIfPresent(String.self, forKey: .propertyType)
        amenities = try container.decodeIfPresent([String].self, forKey: .amenities)
        images = try container.decodeIfPresent([String].self, forKey: .images)
        availableFrom = try container.decodeIfPresent(String.self, forKey: .availableFrom)
        availableUntil = try container.decodeIfPresent(String.self, forKey: .availableUntil)
        leaseDuration = try container.decodeIfPresent(String.self, forKey: .leaseDuration)
        utilitiesIncluded = try container.decode(Bool.self, forKey: .utilitiesIncluded)
        petFriendly = try container.decode(Bool.self, forKey: .petFriendly)
        smokingAllowed = try container.decode(Bool.self, forKey: .smokingAllowed)
        furnished = try container.decode(Bool.self, forKey: .furnished)
        status = try container.decode(RoomStatus.self, forKey: .status)
        owner = try container.decodeIfPresent(User.self, forKey: .owner)
        createdAt = try container.decodeIfPresent(String.self, forKey: .createdAt)
        updatedAt = try container.decodeIfPresent(String.self, forKey: .updatedAt)
    }
    
    // Memberwise initializer for sample data
    init(
        id: String,
        title: String,
        description: String,
        price: Double,
        address: String?,
        city: String?,
        state: String?,
        zipCode: String?,
        bedrooms: Int,
        bathrooms: Double,
        squareFeet: Int?,
        propertyType: String?,
        amenities: [String]?,
        images: [String]?,
        availableFrom: String?,
        availableUntil: String?,
        leaseDuration: String?,
        utilitiesIncluded: Bool,
        petFriendly: Bool,
        smokingAllowed: Bool,
        furnished: Bool,
        status: RoomStatus,
        owner: User?,
        createdAt: String?,
        updatedAt: String?
    ) {
        self.id = id
        self.title = title
        self.description = description
        self.price = (price.isNaN || price.isInfinite || price < 0) ? 0 : price
        self.address = address
        self.city = city
        self.state = state
        self.zipCode = zipCode
        self.bedrooms = max(bedrooms, 0)
        self.bathrooms = (bathrooms.isNaN || bathrooms.isInfinite || bathrooms < 0) ? 0 : bathrooms
        self.squareFeet = squareFeet != nil ? max(squareFeet!, 0) : nil
        self.propertyType = propertyType
        self.amenities = amenities
        self.images = images
        self.availableFrom = availableFrom
        self.availableUntil = availableUntil
        self.leaseDuration = leaseDuration
        self.utilitiesIncluded = utilitiesIncluded
        self.petFriendly = petFriendly
        self.smokingAllowed = smokingAllowed
        self.furnished = furnished
        self.status = status
        self.owner = owner
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
    
    var formattedPrice: String {
        guard !price.isNaN && !price.isInfinite && price >= 0 else {
            return "$0"
        }
        let formatter = NumberFormatter()
        formatter.numberStyle = .currency
        formatter.maximumFractionDigits = 0
        return formatter.string(from: NSNumber(value: price)) ?? "$\(Int(price))"
    }
    
    var mainImage: String? {
        images?.first
    }
    
    var locationString: String {
        if let city = city {
            return city
        } else if let address = address {
            return address.components(separatedBy: ",").first ?? address
        }
        return "Location"
    }
}

enum RoomStatus: String, Codable {
    case available = "AVAILABLE"
    case booked = "BOOKED"
    case rented = "RENTED"
    case unavailable = "UNAVAILABLE"
}

// MARK: - Sample Data
extension Room {
    static let sample = Room(
        id: "1",
        title: "Sunny Brooklyn Loft w/ Rooftop Access",
        description: "Beautiful loft apartment with exposed brick, high ceilings, and amazing natural light. Rooftop access with stunning city views.",
        price: 1800,
        address: "123 Bedford Ave",
        city: "Williamsburg",
        state: "NY",
        zipCode: "11211",
        bedrooms: 1,
        bathrooms: 1,
        squareFeet: 750,
        propertyType: "Apartment",
        amenities: ["WiFi", "Laundry", "Rooftop", "Natural Light"],
        images: ["room1"],
        availableFrom: "2025-02-01",
        availableUntil: nil,
        leaseDuration: "12 months",
        utilitiesIncluded: false,
        petFriendly: true,
        smokingAllowed: false,
        furnished: true,
        status: .available,
        owner: User.sample,
        createdAt: nil,
        updatedAt: nil
    )
    
    static let samples: [Room] = [
        sample,
        Room(
            id: "2",
            title: "Cozy East Village Studio",
            description: "Charming studio in the heart of East Village. Walking distance to great restaurants and nightlife. Perfect for someone who loves the city vibe.",
            price: 2200,
            address: "45 St Marks Pl",
            city: "East Village",
            state: "NY",
            zipCode: "10003",
            bedrooms: 0,
            bathrooms: 1,
            squareFeet: 450,
            propertyType: "Studio",
            amenities: ["WiFi", "Gym", "Doorman", "Elevator"],
            images: ["room2"],
            availableFrom: "2025-01-15",
            availableUntil: nil,
            leaseDuration: "Flexible",
            utilitiesIncluded: true,
            petFriendly: false,
            smokingAllowed: false,
            furnished: true,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "3",
            title: "Spacious 2BR in Brooklyn Heights",
            description: "Large 2 bedroom apartment with modern amenities. Close to subway and parks. Hardwood floors throughout and updated kitchen.",
            price: 2500,
            address: "456 Montague St",
            city: "Brooklyn Heights",
            state: "NY",
            zipCode: "11201",
            bedrooms: 2,
            bathrooms: 1.5,
            squareFeet: 950,
            propertyType: "Apartment",
            amenities: ["WiFi", "Parking", "Laundry", "Dishwasher", "AC"],
            images: ["room3"],
            availableFrom: "2025-03-01",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: false,
            petFriendly: true,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "4",
            title: "Modern 1BR in Lower East Side",
            description: "Recently renovated 1 bedroom with brand new appliances. Great natural light, exposed brick, and close to everything. Perfect for young professionals.",
            price: 1950,
            address: "178 Orchard St",
            city: "Lower East Side",
            state: "NY",
            zipCode: "10002",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 650,
            propertyType: "Apartment",
            amenities: ["WiFi", "Laundry", "Dishwasher", "AC", "Hardwood Floors"],
            images: ["room4"],
            availableFrom: "2025-02-15",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: false,
            petFriendly: true,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "5",
            title: "Bright Room in Bushwick Shared Apartment",
            description: "Private room in a 3BR shared apartment. Large windows, high ceilings, and lots of natural light. Shared kitchen and living room with two friendly roommates.",
            price: 1200,
            address: "234 Wyckoff Ave",
            city: "Bushwick",
            state: "NY",
            zipCode: "11237",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 180,
            propertyType: "Room",
            amenities: ["WiFi", "Laundry", "Shared Kitchen", "Shared Living Room", "Bike Storage"],
            images: ["room5"],
            availableFrom: "2025-01-20",
            availableUntil: nil,
            leaseDuration: "6 months",
            utilitiesIncluded: true,
            petFriendly: false,
            smokingAllowed: false,
            furnished: true,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "6",
            title: "Luxury Studio in SoHo",
            description: "High-end studio in prime SoHo location. Building features include gym, rooftop terrace, and 24/7 doorman. Walking distance to shopping and restaurants.",
            price: 3200,
            address: "89 Spring St",
            city: "SoHo",
            state: "NY",
            zipCode: "10012",
            bedrooms: 0,
            bathrooms: 1,
            squareFeet: 550,
            propertyType: "Studio",
            amenities: ["WiFi", "Gym", "Rooftop", "Doorman", "Elevator", "Concierge"],
            images: ["room6"],
            availableFrom: "2025-02-01",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: true,
            petFriendly: true,
            smokingAllowed: false,
            furnished: true,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "7",
            title: "Charming Brownstone Room in Park Slope",
            description: "Beautiful room in a classic Brooklyn brownstone. Quiet, tree-lined street, close to Prospect Park. Shared with one other roommate who works from home.",
            price: 1400,
            address: "567 7th Ave",
            city: "Park Slope",
            state: "NY",
            zipCode: "11215",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 200,
            propertyType: "Room",
            amenities: ["WiFi", "Laundry", "Shared Kitchen", "Garden Access", "Fireplace"],
            images: ["room7"],
            availableFrom: "2025-03-15",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: false,
            petFriendly: true,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "8",
            title: "Spacious 1BR in Astoria",
            description: "Large one bedroom in Astoria, Queens. Great for commuters - just 15 minutes to Manhattan. Quiet neighborhood with great Greek food scene.",
            price: 1650,
            address: "3210 30th Ave",
            city: "Astoria",
            state: "NY",
            zipCode: "11102",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 700,
            propertyType: "Apartment",
            amenities: ["WiFi", "Laundry", "Dishwasher", "AC", "Parking Available"],
            images: ["room8"],
            availableFrom: "2025-02-10",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: false,
            petFriendly: true,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "9",
            title: "Modern 2BR Loft in DUMBO",
            description: "Stunning converted warehouse loft with exposed brick and beams. Two large bedrooms, open kitchen, and incredible views of Manhattan skyline.",
            price: 4200,
            address: "45 Main St",
            city: "DUMBO",
            state: "NY",
            zipCode: "11201",
            bedrooms: 2,
            bathrooms: 2,
            squareFeet: 1400,
            propertyType: "Loft",
            amenities: ["WiFi", "Laundry", "Dishwasher", "AC", "Exposed Brick", "High Ceilings", "City Views"],
            images: ["room9"],
            availableFrom: "2025-04-01",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: false,
            petFriendly: false,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "10",
            title: "Cozy Room in Greenpoint",
            description: "Comfortable room in a 2BR apartment. Quiet Polish neighborhood, close to waterfront parks. Great for someone who wants a chill vibe.",
            price: 1100,
            address: "128 Greenpoint Ave",
            city: "Greenpoint",
            state: "NY",
            zipCode: "11222",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 150,
            propertyType: "Room",
            amenities: ["WiFi", "Laundry", "Shared Kitchen", "Bike Storage"],
            images: ["room1"],
            availableFrom: "2025-01-25",
            availableUntil: nil,
            leaseDuration: "Flexible",
            utilitiesIncluded: true,
            petFriendly: true,
            smokingAllowed: false,
            furnished: true,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "11",
            title: "Bright 1BR in Upper East Side",
            description: "Classic pre-war building with character. Large one bedroom with updated kitchen and bathroom. Close to Central Park and museums.",
            price: 2800,
            address: "234 E 78th St",
            city: "Upper East Side",
            state: "NY",
            zipCode: "10075",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 750,
            propertyType: "Apartment",
            amenities: ["WiFi", "Doorman", "Elevator", "AC", "Hardwood Floors"],
            images: ["room2"],
            availableFrom: "2025-02-20",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: false,
            petFriendly: false,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "12",
            title: "Modern Studio in Long Island City",
            description: "Brand new building with amazing amenities. Studio apartment with floor-to-ceiling windows and Manhattan views. Gym, pool, and rooftop included.",
            price: 2400,
            address: "4560 Center Blvd",
            city: "Long Island City",
            state: "NY",
            zipCode: "11109",
            bedrooms: 0,
            bathrooms: 1,
            squareFeet: 500,
            propertyType: "Studio",
            amenities: ["WiFi", "Gym", "Pool", "Rooftop", "Doorman", "Elevator", "City Views"],
            images: ["room3"],
            availableFrom: "2025-03-01",
            availableUntil: nil,
            leaseDuration: "12 months",
            utilitiesIncluded: true,
            petFriendly: true,
            smokingAllowed: false,
            furnished: false,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        ),
        Room(
            id: "13",
            title: "Private Room in Crown Heights",
            description: "Large private room in a 3BR apartment. Diverse neighborhood with great food options. Easy access to multiple subway lines.",
            price: 950,
            address: "789 Franklin Ave",
            city: "Crown Heights",
            state: "NY",
            zipCode: "11238",
            bedrooms: 1,
            bathrooms: 1,
            squareFeet: 160,
            propertyType: "Room",
            amenities: ["WiFi", "Laundry", "Shared Kitchen", "Shared Living Room"],
            images: ["room4"],
            availableFrom: "2025-02-05",
            availableUntil: nil,
            leaseDuration: "Flexible",
            utilitiesIncluded: true,
            petFriendly: false,
            smokingAllowed: false,
            furnished: true,
            status: .available,
            owner: nil,
            createdAt: nil,
            updatedAt: nil
        )
    ]
}




