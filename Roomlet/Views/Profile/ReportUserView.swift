//
//  ReportUserView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct ReportUserView: View {
    let user: User
    @Environment(\.dismiss) var dismiss
    @State private var selectedReason: ReportReason = .spam
    @State private var description: String = ""
    @State private var isSubmitting = false
    @State private var errorMessage: String?
    @State private var showSuccessAlert = false
    
    enum ReportReason: String, CaseIterable {
        case spam = "SPAM"
        case inappropriate = "INAPPROPRIATE"
        case harassment = "HARASSMENT"
        case fake = "FAKE"
        case scam = "SCAM"
        case other = "OTHER"
        
        var displayName: String {
            switch self {
            case .spam: return "Spam"
            case .inappropriate: return "Inappropriate Content"
            case .harassment: return "Harassment"
            case .fake: return "Fake Profile"
            case .scam: return "Scam"
            case .other: return "Other"
            }
        }
    }
    
    var body: some View {
        NavigationStack {
            Form {
                Section(header: Text("Report \(user.displayName)")) {
                    Text("Help us keep Roomlet safe by reporting users who violate our community guidelines.")
                        .font(.subheadline)
                        .foregroundColor(.appMutedForeground)
                }
                
                Section(header: Text("Reason")) {
                    Picker("Reason", selection: $selectedReason) {
                        ForEach(ReportReason.allCases, id: \.self) { reason in
                            Text(reason.displayName).tag(reason)
                        }
                    }
                }
                
                Section(header: Text("Additional Details (Optional)")) {
                    TextEditor(text: $description)
                        .frame(minHeight: 100)
                }
                
                if let error = errorMessage {
                    Section {
                        Text(error)
                            .foregroundColor(.red)
                            .font(.caption)
                    }
                }
            }
            .navigationTitle("Report User")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Cancel") {
                        dismiss()
                    }
                }
                
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Submit") {
                        Task {
                            await submitReport()
                        }
                    }
                    .disabled(isSubmitting)
                }
            }
            .alert("Report Submitted", isPresented: $showSuccessAlert) {
                Button("OK") {
                    dismiss()
                }
            } message: {
                Text("Thank you for your report. We'll review it and take appropriate action.")
            }
        }
    }
    
    private func submitReport() async {
        isSubmitting = true
        errorMessage = nil
        
        do {
            let _ = try await APIService.shared.reportUser(
                userId: user.id,
                reason: selectedReason.rawValue,
                description: description.isEmpty ? nil : description
            )
            showSuccessAlert = true
        } catch {
            errorMessage = error.localizedDescription
        }
        
        isSubmitting = false
    }
}

#Preview {
    ReportUserView(user: User.sample)
        .preferredColorScheme(.dark)
}

