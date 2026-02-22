//
//  DeleteAccountView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct DeleteAccountView: View {
    @Environment(\.dismiss) var dismiss
    @State private var confirmationText = ""
    @State private var isDeleting = false
    @State private var errorMessage: String?
    @State private var showSuccessAlert = false
    
    private let requiredText = "DELETE"
    
    var canDelete: Bool {
        confirmationText == requiredText && !isDeleting
    }
    
    var body: some View {
        NavigationStack {
            Form {
                Section {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack {
                            Image(systemName: "exclamationmark.triangle.fill")
                                .foregroundColor(.red)
                            Text("Warning")
                                .font(.headline)
                                .foregroundColor(.red)
                        }
                        
                        Text("Deleting your account is permanent and cannot be undone. This will:")
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                        
                        VStack(alignment: .leading, spacing: 8) {
                            Text("• Delete all your profile information")
                            Text("• Remove all your room listings")
                            Text("• Delete all your messages and conversations")
                            Text("• Remove all your saved rooms and matches")
                            Text("• Cancel any pending bookings")
                        }
                        .font(.subheadline)
                        .foregroundColor(.appMutedForeground)
                    }
                    .padding(.vertical, 8)
                }
                
                Section(header: Text("Confirm Deletion")) {
                    Text("Type \"\(requiredText)\" to confirm")
                        .font(.subheadline)
                        .foregroundColor(.appMutedForeground)
                    
                    TextField("Type DELETE to confirm", text: $confirmationText)
                        .autocapitalization(.allCharacters)
                }
                
                if let error = errorMessage {
                    Section {
                        Text(error)
                            .foregroundColor(.red)
                            .font(.caption)
                    }
                }
                
                Section {
                    Button(action: {
                        Task {
                            await deleteAccount()
                        }
                    }) {
                        HStack {
                            if isDeleting {
                                ProgressView()
                                    .tint(.white)
                            } else {
                                Text("Delete My Account")
                                    .foregroundColor(.white)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 44)
                        .background(canDelete ? Color.red : Color.gray)
                        .cornerRadius(8)
                    }
                    .disabled(!canDelete)
                }
            }
            .navigationTitle("Delete Account")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Cancel") {
                        dismiss()
                    }
                }
            }
            .alert("Account Deleted", isPresented: $showSuccessAlert) {
                Button("OK") {
                    // App will sign out automatically
                }
            } message: {
                Text("Your account has been permanently deleted.")
            }
        }
    }
    
    private func deleteAccount() async {
        isDeleting = true
        errorMessage = nil
        
        do {
            try await APIService.shared.deleteAccount()
            showSuccessAlert = true
        } catch {
            errorMessage = error.localizedDescription
        }
        
        isDeleting = false
    }
}

#Preview {
    DeleteAccountView()
        .preferredColorScheme(.dark)
}

