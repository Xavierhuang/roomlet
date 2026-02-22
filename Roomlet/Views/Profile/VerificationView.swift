//
//  VerificationView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/29/25.
//

import SwiftUI
import PhotosUI

struct VerificationView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject var apiService: APIService
    
    @State private var selectedIDImage: UIImage?
    @State private var photosPickerItem: PhotosPickerItem?
    @State private var idDocumentType: String = ""
    @State private var isUploading = false
    @State private var isSubmitting = false
    @State private var errorMessage: String?
    @State private var showError = false
    @State private var showSuccess = false
    @State private var uploadedDocumentUrl: String?
    
    let idTypes = [
        ("passport", "Passport"),
        ("drivers_license", "Driver's License"),
        ("national_id", "National ID")
    ]
    
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    headerSection
                    idTypeSection
                    idUploadSection
                    privacyNotice
                    submitButton
                }
            }
            .background(Color.appBackground)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Cancel") {
                        dismiss()
                    }
                    .foregroundColor(.appMutedForeground)
                }
            }
        }
        .onChange(of: photosPickerItem) { _, newItem in
            Task {
                if let newItem = newItem {
                    if let data = try? await newItem.loadTransferable(type: Data.self),
                       let image = UIImage(data: data) {
                        await MainActor.run {
                            selectedIDImage = image
                        }
                    }
                }
            }
        }
        .alert("Error", isPresented: $showError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(errorMessage ?? "An error occurred")
        }
        .alert("Success", isPresented: $showSuccess) {
            Button("OK", role: .cancel) {
                dismiss()
            }
        } message: {
            Text("Your verification request has been submitted. We'll review it and get back to you soon.")
        }
    }
    
    private var headerSection: some View {
        VStack(spacing: 12) {
            Image(systemName: "checkmark.shield.fill")
                .font(.system(size: 60))
                .foregroundColor(.appPrimary)
            
            Text("Get Verified")
                .font(.title.weight(.bold))
                .foregroundColor(.white)
            
            Text("Upload a government-issued ID to verify your identity and boost your profile visibility")
                .font(.subheadline)
                .foregroundColor(.appMutedForeground)
                .multilineTextAlignment(.center)
                .padding(.horizontal)
        }
        .padding(.top, 20)
    }
    
    private var idTypeSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("ID Document Type")
                .font(.headline)
                .foregroundColor(.white)
            
            VStack(spacing: 8) {
                ForEach(idTypes, id: \.0) { type in
                    idTypeButton(type: type)
                }
            }
        }
        .padding(.horizontal, 16)
    }
    
    private func idTypeButton(type: (String, String)) -> some View {
        Button(action: {
            idDocumentType = type.0
        }) {
            HStack {
                Text(type.1)
                    .font(.body)
                    .foregroundColor(.white)
                
                Spacer()
                
                if idDocumentType == type.0 {
                    Image(systemName: "checkmark.circle.fill")
                        .foregroundColor(.appPrimary)
                } else {
                    Image(systemName: "circle")
                        .foregroundColor(.appMutedForeground)
                }
            }
            .padding(16)
            .background(idDocumentType == type.0 ? Color.appPrimary.opacity(0.2) : Color.appCard)
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(idDocumentType == type.0 ? Color.appPrimary.opacity(0.5) : Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
    }
    
    private var idUploadSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Upload ID Document")
                .font(.headline)
                .foregroundColor(.white)
            
            if let selectedIDImage = selectedIDImage {
                idImagePreview(image: selectedIDImage)
            } else {
                idUploadButton
            }
        }
        .padding(.horizontal, 16)
    }
    
    private func idImagePreview(image: UIImage) -> some View {
        VStack(spacing: 12) {
            Image(uiImage: image)
                .resizable()
                .aspectRatio(contentMode: .fit)
                .frame(maxHeight: 300)
                .cornerRadius(12)
                .overlay(
                    RoundedRectangle(cornerRadius: 12)
                        .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
                )
            
            Button(action: {
                selectedIDImage = nil
                photosPickerItem = nil
            }) {
                Text("Remove")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(.red)
            }
        }
    }
    
    private var idUploadButton: some View {
        PhotosPicker(selection: $photosPickerItem, matching: .images) {
            VStack(spacing: 12) {
                Image(systemName: "doc.badge.plus")
                    .font(.system(size: 40))
                    .foregroundColor(.appPrimary)
                
                Text("Select ID Document")
                    .font(.headline)
                    .foregroundColor(.white)
                
                Text("JPEG, PNG, or PDF (max 10MB)")
                    .font(.caption)
                    .foregroundColor(.appMutedForeground)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 200)
            .background(Color.appCard)
            .cornerRadius(12)
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .stroke(Color.appBorder.opacity(0.5), lineWidth: 1)
            )
        }
    }
    
    private var privacyNotice: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 8) {
                Image(systemName: "lock.shield.fill")
                    .foregroundColor(.appPrimary)
                Text("Privacy & Security")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(.white)
            }
            
            Text("Your ID document is stored securely and only used for verification purposes. We never share your personal information with third parties.")
                .font(.caption)
                .foregroundColor(.appMutedForeground)
        }
        .padding(16)
        .background(Color.appPrimary.opacity(0.1))
        .cornerRadius(12)
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(Color.appPrimary.opacity(0.3), lineWidth: 1)
        )
        .padding(.horizontal, 16)
    }
    
    private var submitButton: some View {
        Button(action: {
            Task {
                await submitVerification()
            }
        }) {
            if isSubmitting || isUploading {
                ProgressView()
                    .progressViewStyle(CircularProgressViewStyle(tint: .white))
            } else {
                Text("Submit for Verification")
                    .font(.headline)
                    .foregroundColor(.white)
            }
        }
        .frame(maxWidth: .infinity)
        .frame(height: 52)
        .background(buttonBackground)
        .cornerRadius(16)
        .disabled(isSubmitting || isUploading || selectedIDImage == nil || idDocumentType.isEmpty)
        .padding(.horizontal, 16)
        .padding(.bottom, 100)
    }
    
    private var buttonBackground: LinearGradient {
        if selectedIDImage != nil && !idDocumentType.isEmpty {
            return LinearGradient.pinkGradient
        } else {
            return LinearGradient(colors: [Color.gray, Color.gray], startPoint: .leading, endPoint: .trailing)
        }
    }
    
    private func submitVerification() async {
        guard let selectedIDImage = selectedIDImage else {
            errorMessage = "Please select an ID document"
            showError = true
            return
        }
        
        guard !idDocumentType.isEmpty else {
            errorMessage = "Please select an ID document type"
            showError = true
            return
        }
        
        isUploading = true
        
        do {
            // Resize image if needed
            let resizedImage = selectedIDImage.resized(toMaxSize: 1920)
            guard let imageData = resizedImage.jpegData(compressionQuality: 0.8) else {
                throw APIError.networkError(NSError(domain: "ImageProcessingError", code: -1, userInfo: [NSLocalizedDescriptionKey: "Failed to convert image to JPEG data"]))
            }
            
            // Upload ID document
            let uploadResponse = try await apiService.uploadImage(
                imageData: imageData,
                filename: "id_document.jpg",
                type: "id_document"
            )
            
            uploadedDocumentUrl = uploadResponse.url
            
            // Update user profile with ID document fields
            let _ = try await apiService.updateIDDocument(
                idDocumentUrl: uploadResponse.url,
                idDocumentType: idDocumentType
            )
            
            isUploading = false
            isSubmitting = true
            
            // Submit verification request
            let _ = try await apiService.submitVerification()
            
            isSubmitting = false
            showSuccess = true
            
        } catch {
            isUploading = false
            isSubmitting = false
            
            if let apiError = error as? APIError {
                errorMessage = apiError.localizedDescription
            } else {
                errorMessage = "Failed to submit verification. Please try again later."
            }
            showError = true
        }
    }
}

#Preview {
    VerificationView()
        .preferredColorScheme(.dark)
}

