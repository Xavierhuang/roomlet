//
//  EditPreferencesView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct EditPreferencesView: View {
    @Environment(\.dismiss) var dismiss
    @ObservedObject var viewModel: ProfileViewModel
    
    @State private var budgetRange: String = ""
    @State private var neighborhoods: String = ""
    @State private var moveInDate: String = ""
    
    var body: some View {
        NavigationStack {
            Form {
                Section(header: Text("Budget")) {
                    TextField("e.g., $1,500 - $2,000/mo", text: $budgetRange)
                }
                
                Section(header: Text("Neighborhoods")) {
                    TextField("e.g., Williamsburg, Bushwick, LES", text: $neighborhoods)
                }
                
                Section(header: Text("Move-in Date")) {
                    TextField("e.g., Feb 1 - flexible", text: $moveInDate)
                }
            }
            .navigationTitle("Edit Preferences")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button("Cancel") {
                        dismiss()
                    }
                }
                
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Save") {
                        savePreferences()
                    }
                }
            }
            .onAppear {
                budgetRange = viewModel.budgetRange
                neighborhoods = viewModel.neighborhoods
                moveInDate = viewModel.moveInDate
            }
        }
    }
    
    private func savePreferences() {
        viewModel.budgetRange = budgetRange
        viewModel.neighborhoods = neighborhoods
        viewModel.moveInDate = moveInDate
        dismiss()
    }
}

#Preview {
    EditPreferencesView(viewModel: ProfileViewModel())
        .preferredColorScheme(.dark)
}

