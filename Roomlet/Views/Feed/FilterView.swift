//
//  FilterView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct FilterView: View {
    @Environment(\.dismiss) private var dismiss
    @Binding var filters: RoomFilters
    let onApply: (RoomFilters) -> Void
    
    @State private var localFilters: RoomFilters
    
    init(filters: Binding<RoomFilters>, onApply: @escaping (RoomFilters) -> Void) {
        self._filters = filters
        self.onApply = onApply
        _localFilters = State(initialValue: filters.wrappedValue)
    }
    
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    // Price Range
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Price Range")
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        HStack(spacing: 16) {
                            VStack(alignment: .leading, spacing: 6) {
                                Text("Min Price")
                                    .font(.subheadline)
                                    .foregroundColor(.appMutedForeground)
                                
                                TextField("$0", text: Binding(
                                    get: { localFilters.minPrice.map { String(Int($0)) } ?? "" },
                                    set: { localFilters.minPrice = Double($0) }
                                ))
                                .keyboardType(.numberPad)
                                .font(.body)
                                .foregroundColor(.white)
                                .padding(.horizontal, 14)
                                .padding(.vertical, 12)
                                .background(Color.appMuted.opacity(0.5))
                                .cornerRadius(12)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12)
                                        .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                                )
                            }
                            
                            VStack(alignment: .leading, spacing: 6) {
                                Text("Max Price")
                                    .font(.subheadline)
                                    .foregroundColor(.appMutedForeground)
                                
                                TextField("$10000", text: Binding(
                                    get: { localFilters.maxPrice.map { String(Int($0)) } ?? "" },
                                    set: { localFilters.maxPrice = Double($0) }
                                ))
                                .keyboardType(.numberPad)
                                .font(.body)
                                .foregroundColor(.white)
                                .padding(.horizontal, 14)
                                .padding(.vertical, 12)
                                .background(Color.appMuted.opacity(0.5))
                                .cornerRadius(12)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12)
                                        .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                                )
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 16)
                    
                    // Bedrooms
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Bedrooms")
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                FilterChip(
                                    title: "Any",
                                    isSelected: localFilters.bedrooms == nil
                                ) {
                                    localFilters.bedrooms = nil
                                }
                                
                                ForEach(0...4, id: \.self) { count in
                                    FilterChip(
                                        title: count == 0 ? "Studio" : "\(count)+",
                                        isSelected: localFilters.bedrooms == count
                                    ) {
                                        localFilters.bedrooms = count
                                    }
                                }
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                    
                    // Location
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Location")
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        TextField("City or neighborhood", text: Binding(
                            get: { localFilters.location ?? "" },
                            set: { localFilters.location = $0.isEmpty ? nil : $0 }
                        ))
                        .font(.body)
                        .foregroundColor(.white)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 12)
                        .background(Color.appMuted.opacity(0.5))
                        .cornerRadius(12)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                        )
                    }
                    .padding(.horizontal, 16)
                    
                    // Property Type
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Property Type")
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                FilterChip(
                                    title: "Any",
                                    isSelected: localFilters.propertyType == nil
                                ) {
                                    localFilters.propertyType = nil
                                }
                                
                                ForEach(["Apartment", "Studio", "Room", "Loft", "House"], id: \.self) { type in
                                    FilterChip(
                                        title: type,
                                        isSelected: localFilters.propertyType == type
                                    ) {
                                        localFilters.propertyType = type
                                    }
                                }
                            }
                        }
                    }
                    .padding(.horizontal, 16)
                    
                    // Quick Filters
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Quick Filters")
                            .font(.headline)
                            .foregroundColor(.white)
                        
                        VStack(spacing: 8) {
                            FilterToggle(
                                title: "Utilities Included",
                                icon: "bolt.fill",
                                isOn: Binding(
                                    get: { localFilters.utilitiesIncluded ?? false },
                                    set: { localFilters.utilitiesIncluded = $0 }
                                )
                            )
                            
                            FilterToggle(
                                title: "Pet Friendly",
                                icon: "pawprint.fill",
                                isOn: Binding(
                                    get: { localFilters.petFriendly ?? false },
                                    set: { localFilters.petFriendly = $0 }
                                )
                            )
                            
                            FilterToggle(
                                title: "Furnished",
                                icon: "sofa.fill",
                                isOn: Binding(
                                    get: { localFilters.furnished ?? false },
                                    set: { localFilters.furnished = $0 }
                                )
                            )
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 100)
                }
            }
            .background(Color.appBackground)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Reset") {
                        localFilters = RoomFilters()
                    }
                    .foregroundColor(.appPrimary)
                }
                
                ToolbarItem(placement: .navigationBarTrailing) {
                    HStack(spacing: 16) {
                        Button("Cancel") {
                            dismiss()
                        }
                        .foregroundColor(.appMutedForeground)
                        
                        Button("Apply") {
                            filters = localFilters
                            onApply(localFilters)
                            dismiss()
                        }
                        .font(.body.weight(.semibold))
                        .foregroundColor(.appPrimary)
                    }
                }
            }
        }
    }
}

struct RoomFilters {
    var minPrice: Double? = nil
    var maxPrice: Double? = nil
    var bedrooms: Int? = nil
    var location: String? = nil
    var amenities: [String]? = nil
    var propertyType: String? = nil
    var petFriendly: Bool? = nil
    var furnished: Bool? = nil
    var utilitiesIncluded: Bool? = nil
    
    var hasActiveFilters: Bool {
        minPrice != nil || maxPrice != nil || bedrooms != nil || 
        location != nil || (amenities != nil && !amenities!.isEmpty) || 
        propertyType != nil || petFriendly != nil || furnished != nil || utilitiesIncluded != nil
    }
}

struct FilterChip: View {
    let title: String
    let isSelected: Bool
    let action: () -> Void
    
    var body: some View {
        Button(action: action) {
            Text(title)
                .font(.subheadline.weight(.medium))
                .foregroundColor(isSelected ? .appPrimary : .white)
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
                .background(isSelected ? Color.appPrimary.opacity(0.2) : Color.appCard)
                .cornerRadius(20)
                .overlay(
                    RoundedRectangle(cornerRadius: 20)
                        .stroke(isSelected ? Color.appPrimary.opacity(0.5) : Color.appBorder, lineWidth: 1)
                )
        }
    }
}

struct FilterToggle: View {
    let title: String
    let icon: String
    @Binding var isOn: Bool
    
    var body: some View {
        Button(action: {
            isOn.toggle()
        }) {
            HStack {
                Image(systemName: icon)
                    .font(.body)
                    .foregroundColor(.appPrimary)
                    .frame(width: 24)
                
                Text(title)
                    .font(.body)
                    .foregroundColor(.white)
                
                Spacer()
                
                Toggle("", isOn: $isOn)
                    .labelsHidden()
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
            .background(Color.appCard)
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

#Preview {
    FilterView(filters: .constant(RoomFilters())) { _ in }
        .preferredColorScheme(.dark)
}



