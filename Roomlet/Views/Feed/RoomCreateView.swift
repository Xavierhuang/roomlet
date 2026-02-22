//
//  RoomCreateView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI
import PhotosUI

struct RoomCreateView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject var apiService: APIService
    
    @State private var title = ""
    @State private var description = ""
    @State private var price = ""
    @State private var address = ""
    @State private var city = ""
    @State private var bedrooms = 1
    @State private var bathrooms = 1.0
    @State private var propertyType = "Apartment"
    @State private var utilitiesIncluded = false
    @State private var petFriendly = false
    @State private var furnished = false
    @State private var selectedAmenities: [String] = []
    @State private var customAmenityInput: String = ""
    @State private var selectedImages: [UIImage] = []
    @State private var uploadedImageIds: [String] = []
    @State private var isUploadingImages = false
    @State private var photosPickerItems: [PhotosPickerItem] = []
    @State private var isLoading = false
    @State private var errorMessage: String?
    @State private var showSuccess = false
    
    let propertyTypes = ["Apartment", "House", "Room", "Studio", "Condo", "Townhouse", "Other"]
    
    let availableAmenities = [
        ("WiFi", "wifi", Color.tagPink),
        ("Parking", "car.fill", Color.tagGreen),
        ("Laundry", "washer.fill", Color.tagPurple),
        ("Air Conditioning", "snowflake", Color.tagAmber),
        ("Dishwasher", "dishwasher.fill", Color.tagCoral),
        ("Gym", "figure.run", Color.tagPink),
        ("Rooftop", "building.2", Color.tagGreen),
        ("Doorman", "person.fill.checkmark", Color.tagPurple),
        ("Balcony", "house.lodge", Color.tagAmber),
        ("Garage", "car.2.fill", Color.tagCoral),
    ]
    
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    // Title
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Title")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        TextField("e.g., Cozy 1BR in Williamsburg", text: $title)
                            .textFieldStyle(FormTextFieldStyle())
                    }
                    
                    // Description
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text("Description")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            Spacer()
                            Text("\(description.count)/10 min")
                                .font(.caption2)
                                .foregroundColor(description.count >= 10 ? .appMutedForeground : .red)
                        }
                        TextEditor(text: $description)
                            .frame(minHeight: 120)
                            .padding(12)
                            .background(Color.appCard)
                            .foregroundColor(.white)
                            .cornerRadius(12)
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(description.count >= 10 ? Color.appBorder.opacity(0.5) : Color.red.opacity(0.5), lineWidth: 1)
                            )
                        if description.count > 0 && description.count < 10 {
                            Text("Description must be at least 10 characters")
                                .font(.caption2)
                                .foregroundColor(.red)
                        }
                    }
                    
                    // Price
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Monthly Rent")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        HStack {
                            Text("$")
                                .foregroundColor(.appMutedForeground)
                            TextField("0", text: $price)
                                .keyboardType(.numberPad)
                                .textFieldStyle(FormTextFieldStyle())
                        }
                    }
                    
                    // Address
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Address")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        TextField("Street address", text: $address)
                            .textFieldStyle(FormTextFieldStyle())
                    }
                    
                    // City
                    VStack(alignment: .leading, spacing: 8) {
                        Text("City")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        TextField("e.g., Brooklyn", text: $city)
                            .textFieldStyle(FormTextFieldStyle())
                    }
                    
                    // Photos
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Photos")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        
                        // Image grid
                        if !selectedImages.isEmpty {
                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 12) {
                                    ForEach(Array(selectedImages.enumerated()), id: \.offset) { index, image in
                                        ZStack(alignment: .topTrailing) {
                                            Image(uiImage: image)
                                                .resizable()
                                                .aspectRatio(contentMode: .fill)
                                                .frame(width: 120, height: 120)
                                                .clipped()
                                                .cornerRadius(12)
                                            
                                            Button(action: {
                                                selectedImages.remove(at: index)
                                            }) {
                                                Image(systemName: "xmark.circle.fill")
                                                    .foregroundColor(.red)
                                                    .background(Color.white)
                                                    .clipShape(Circle())
                                            }
                                            .padding(4)
                                        }
                                    }
                                }
                            }
                        }
                        
                        // Add photos button
                        PhotosPicker(
                            selection: $photosPickerItems,
                            maxSelectionCount: 10,
                            matching: .images
                        ) {
                            HStack {
                                Image(systemName: "photo.on.rectangle")
                                Text(selectedImages.isEmpty ? "Add Photos" : "Add More Photos")
                            }
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .frame(height: 44)
                            .background(Color.appCard)
                            .cornerRadius(12)
                            .overlay(
                                RoundedRectangle(cornerRadius: 12)
                                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                            )
                        }
                        .onChange(of: photosPickerItems) { newItems in
                            Task {
                                await loadImages(from: newItems)
                            }
                        }
                        
                        if isUploadingImages {
                            HStack {
                                ProgressView()
                                    .progressViewStyle(CircularProgressViewStyle(tint: .white))
                                Text("Uploading images...")
                                    .font(.caption)
                                    .foregroundColor(.appMutedForeground)
                            }
                        }
                    }
                    .padding(16)
                    .background(Color.appCard)
                    .cornerRadius(12)
                    .overlay(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                    )
                    
                    // Bedrooms & Bathrooms
                    HStack(spacing: 16) {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Bedrooms")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            Stepper("\(bedrooms)", value: $bedrooms, in: 0...10)
                                .foregroundColor(.white)
                                .padding(12)
                                .background(Color.appCard)
                                .cornerRadius(12)
                        }
                        
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Bathrooms")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            Stepper(String(format: "%.1f", bathrooms), value: $bathrooms, in: 0.5...10, step: 0.5)
                                .foregroundColor(.white)
                                .padding(12)
                                .background(Color.appCard)
                                .cornerRadius(12)
                        }
                    }
                    
                    // Property Type
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Property Type")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        Picker("Property Type", selection: $propertyType) {
                            ForEach(propertyTypes, id: \.self) { type in
                                Text(type).tag(type)
                            }
                        }
                        .pickerStyle(.menu)
                        .padding(12)
                        .background(Color.appCard)
                        .foregroundColor(.white)
                        .cornerRadius(12)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                        )
                    }
                    
                    // Features
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Features")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        
                        VStack(spacing: 12) {
                            Toggle("Utilities Included", isOn: $utilitiesIncluded)
                                .toggleStyle(FormToggleStyle())
                            
                            Toggle("Pet Friendly", isOn: $petFriendly)
                                .toggleStyle(FormToggleStyle())
                            
                            Toggle("Furnished", isOn: $furnished)
                                .toggleStyle(FormToggleStyle())
                        }
                        .padding(16)
                        .background(Color.appCard)
                        .cornerRadius(12)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                        )
                    }
                    
                    // Amenities/Tags
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Amenities & Tags")
                            .font(.subheadline.weight(.medium))
                            .foregroundColor(.white)
                        
                        // Custom amenity input
                        HStack {
                            TextField("Add custom amenity", text: $customAmenityInput)
                                .textFieldStyle(FormTextFieldStyle())
                                .onSubmit {
                                    addCustomAmenity()
                                }
                            
                            Button(action: addCustomAmenity) {
                                Image(systemName: "plus.circle.fill")
                                    .font(.title3)
                                    .foregroundColor(.appPrimary)
                            }
                            .disabled(customAmenityInput.trimmingCharacters(in: .whitespaces).isEmpty)
                        }
                        
                        // Display all amenities (predefined + custom)
                        LazyVGrid(columns: [GridItem(.adaptive(minimum: 100))], spacing: 12) {
                            // Predefined amenities
                            ForEach(availableAmenities, id: \.0) { amenity in
                                AmenityButton(
                                    amenityName: amenity.0,
                                    icon: amenity.1,
                                    color: amenity.2,
                                    selectedAmenities: $selectedAmenities
                                )
                            }
                            
                            // Custom amenities
                            ForEach(customAmenities, id: \.self) { amenityName in
                                CustomAmenityButton(
                                    amenityName: amenityName,
                                    selectedAmenities: $selectedAmenities
                                )
                            }
                        }
                        .padding(.vertical, 8)
                    }
                    .padding(16)
                    .background(Color.appCard)
                    .cornerRadius(12)
                    .overlay(
                        RoundedRectangle(cornerRadius: 12)
                            .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                    )
                    
                    // Error message
                    if let error = errorMessage {
                        Text(error)
                            .font(.caption)
                            .foregroundColor(.red)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    
                    // Submit button
                    Button(action: createRoom) {
                        if isLoading {
                            ProgressView()
                                .progressViewStyle(CircularProgressViewStyle(tint: .white))
                        } else {
                            Text("List Room")
                                .font(.headline)
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 52)
                    .background(LinearGradient.pinkGradient)
                    .foregroundColor(.white)
                    .cornerRadius(26)
                    .disabled(isLoading || title.isEmpty || description.isEmpty || description.count < 10 || price.isEmpty)
                    .opacity((isLoading || title.isEmpty || description.isEmpty || description.count < 10 || price.isEmpty) ? 0.6 : 1)
                    
                    Spacer(minLength: 100)
                }
                .padding(.horizontal, 16)
                .padding(.top, 8)
            }
            .background(Color.appBackground)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .principal) {
                    Text("List Room")
                        .font(.headline)
                        .foregroundColor(.white)
                }
            }
            .alert("Success", isPresented: $showSuccess) {
                Button("OK") {
                    dismiss()
                }
            } message: {
                Text("Your room listing has been created successfully!")
            }
        }
    }
    
    private func createRoom() {
        guard !title.isEmpty, !description.isEmpty, !price.isEmpty else {
            errorMessage = "Please fill in all required fields"
            return
        }
        
        guard description.count >= 10 else {
            errorMessage = "Description must be at least 10 characters long"
            return
        }
        
        guard let priceValue = Double(price), priceValue > 0 else {
            errorMessage = "Please enter a valid price"
            return
        }
        
        isLoading = true
        errorMessage = nil
        
        Task {
            do {
                // Upload images first
                uploadedImageIds = []
                if !selectedImages.isEmpty {
                    isUploadingImages = true
                    for image in selectedImages {
                        // Resize image to max 1920x1920 for faster upload (room images can be larger than profile pics)
                        let resizedImage = image.resized(toMaxSize: 1920)
                        
                        guard let imageData = resizedImage.jpegData(compressionQuality: 0.8) else { continue }
                        let filename = "room_\(UUID().uuidString).jpg"
                        let uploadResponse = try await apiService.uploadImage(imageData: imageData, filename: filename)
                        // Use attachmentId if available, otherwise fall back to fileId
                        if let attachmentId = uploadResponse.attachmentId {
                            uploadedImageIds.append(attachmentId)
                        } else {
                            uploadedImageIds.append(uploadResponse.fileId)
                        }
                    }
                    isUploadingImages = false
                }
                
                var roomData: [String: Any] = [
                    "title": title,
                    "description": description,
                    "minPrice": priceValue,
                    "price": priceValue,
                    "address": address,
                    "city": city,
                    "bedrooms": bedrooms,
                    "bathrooms": bathrooms,
                    "propertyType": propertyType,
                    "utilitiesIncluded": utilitiesIncluded,
                    "petFriendly": petFriendly,
                    "furnished": furnished,
                    "smokingAllowed": false, // Always false - option removed from UI
                    "amenities": selectedAmenities,
                    "status": "AVAILABLE"
                ]
                
                // Add image IDs if any were uploaded
                if !uploadedImageIds.isEmpty {
                    roomData["imageIds"] = uploadedImageIds
                }
                
                let _ = try await apiService.createRoom(roomData: roomData)
                
                await MainActor.run {
                    isLoading = false
                    showSuccess = true
                }
            } catch {
                await MainActor.run {
                    isLoading = false
                    if let apiError = error as? APIError {
                        // Extract detailed error message
                        switch apiError {
                        case .unauthorized:
                            errorMessage = "Your session has expired. Please log out and log back in to continue."
                        case .networkError(let nsError):
                            if nsError.code == 401 {
                                errorMessage = "Your session has expired. Please log out and log back in to continue."
                            } else {
                                errorMessage = nsError.localizedDescription
                            }
                        default:
                            errorMessage = apiError.localizedDescription
                        }
                    } else {
                        let errorDesc = error.localizedDescription
                        if errorDesc.contains("Unauthorized") || errorDesc.contains("401") {
                            errorMessage = "Your session has expired. Please log out and log back in to continue."
                        } else {
                            errorMessage = errorDesc.isEmpty 
                                ? "Failed to create listing. Please try again." 
                                : errorDesc
                        }
                    }
                }
            }
        }
    }
    
    // Get custom amenities (amenities that aren't in the predefined list)
    private var customAmenities: [String] {
        selectedAmenities.filter { amenityName in
            !availableAmenities.contains { $0.0 == amenityName }
        }.sorted()
    }
    
    private func addCustomAmenity() {
        let trimmed = customAmenityInput.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else { return }
        
        // Don't add if it's already selected
        guard !selectedAmenities.contains(trimmed) else {
            customAmenityInput = ""
            return
        }
        
        selectedAmenities.append(trimmed)
        customAmenityInput = ""
    }
    
    private func loadImages(from items: [PhotosPickerItem]) async {
        var loadedImages: [UIImage] = []
        
        for item in items {
            if let data = try? await item.loadTransferable(type: Data.self),
               let image = UIImage(data: data) {
                loadedImages.append(image)
            }
        }
        
        await MainActor.run {
            selectedImages.append(contentsOf: loadedImages)
            photosPickerItems = []
        }
    }
}

struct AmenityButton: View {
    let amenityName: String
    let icon: String
    let color: Color
    @Binding var selectedAmenities: [String]
    
    private var isSelected: Bool {
        selectedAmenities.contains(amenityName)
    }
    
    var body: some View {
        Button(action: {
            if let index = selectedAmenities.firstIndex(of: amenityName) {
                selectedAmenities.remove(at: index)
            } else {
                selectedAmenities.append(amenityName)
            }
        }) {
            HStack(spacing: 4) {
                Image(systemName: icon)
                    .font(.caption2)
                Text(amenityName)
                    .font(.caption.weight(.medium))
            }
            .foregroundColor(isSelected ? .white : color)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(isSelected ? color : color.opacity(0.2))
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(color, lineWidth: isSelected ? 0 : 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

struct CustomAmenityButton: View {
    let amenityName: String
    @Binding var selectedAmenities: [String]
    
    private var isSelected: Bool {
        selectedAmenities.contains(amenityName)
    }
    
    var body: some View {
        Button(action: {
            if let index = selectedAmenities.firstIndex(of: amenityName) {
                selectedAmenities.remove(at: index)
            } else {
                selectedAmenities.append(amenityName)
            }
        }) {
            HStack(spacing: 4) {
                Text(amenityName)
                    .font(.caption.weight(.medium))
            }
            .foregroundColor(isSelected ? .white : .appPrimary)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(isSelected ? Color.appPrimary : Color.appPrimary.opacity(0.2))
            .cornerRadius(16)
            .overlay(
                RoundedRectangle(cornerRadius: 16)
                    .stroke(Color.appPrimary, lineWidth: isSelected ? 0 : 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
    }
}

struct FormTextFieldStyle: TextFieldStyle {
    func _body(configuration: TextField<Self._Label>) -> some View {
        configuration
            .padding(16)
            .background(Color.appCard)
            .foregroundColor(.white)
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
    }
}

struct FormToggleStyle: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack {
            configuration.label
                .foregroundColor(.white)
            Spacer()
            Toggle("", isOn: configuration.$isOn)
                .labelsHidden()
        }
    }
}

#Preview {
    RoomCreateView()
        .environmentObject(APIService.shared)
        .preferredColorScheme(.dark)
}

