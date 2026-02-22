//
//  LoginView.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/8/25.
//

import SwiftUI

struct LoginView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject var apiService: APIService
    
    @State private var email = ""
    @State private var password = ""
    @State private var isLoading = false
    @State private var errorMessage: String?
    @State private var showSignUp = false
    
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 32) {
                    // Logo/Header
                    VStack(spacing: 12) {
                        Image(systemName: "house.fill")
                            .font(.system(size: 60))
                            .foregroundColor(.appPrimary)
                        
                        Text("Welcome to Roomlet")
                            .font(.title.weight(.bold))
                            .foregroundColor(.white)
                        
                        Text("Find your perfect roommate match")
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                    }
                    .padding(.top, 40)
                    
                    // Form
                    VStack(spacing: 20) {
                        // Email
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Email")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            
                            TextField("Enter your email", text: $email)
                                .textFieldStyle(LoginTextFieldStyle())
                                .keyboardType(.emailAddress)
                                .autocapitalization(.none)
                        }
                        
                        // Password
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Password")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            
                            SecureField("Enter your password", text: $password)
                                .textFieldStyle(LoginTextFieldStyle())
                        }
                        
                        // Error message
                        if let error = errorMessage {
                            Text(error)
                                .font(.caption)
                                .foregroundColor(.red)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        
                        // Sign In Button
                        Button(action: signIn) {
                            if isLoading {
                                ProgressView()
                                    .progressViewStyle(CircularProgressViewStyle(tint: .white))
                            } else {
                                Text("Sign In")
                                    .font(.headline)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 52)
                        .background(LinearGradient.pinkGradient)
                        .foregroundColor(.white)
                        .cornerRadius(26)
                        .disabled(isLoading || email.isEmpty || password.isEmpty)
                        .opacity((isLoading || email.isEmpty || password.isEmpty) ? 0.6 : 1)
                    }
                    .padding(.horizontal, 24)
                    
                    // Sign Up Link
                    HStack(spacing: 4) {
                        Text("Don't have an account?")
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                        
                        Button(action: { showSignUp = true }) {
                            Text("Sign Up")
                                .font(.subheadline.weight(.semibold))
                                .foregroundColor(.appPrimary)
                        }
                    }
                    .padding(.bottom, 40)
                }
            }
            .background(Color.appBackground)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Cancel") {
                        dismiss()
                    }
                    .foregroundColor(.appPrimary)
                }
            }
            .sheet(isPresented: $showSignUp) {
                SignUpView()
            }
        }
    }
    
    private func signIn() {
        isLoading = true
        errorMessage = nil
        
        Task {
            do {
                let _ = try await apiService.signIn(email: email, password: password)
                await MainActor.run {
                    isLoading = false
                    dismiss()
                }
            } catch let error as APIError {
                await MainActor.run {
                    isLoading = false
                    // Extract error message from APIError
                    switch error {
                    case .unauthorized:
                        errorMessage = "Invalid email or password. Please check your credentials and try again."
                    case .networkError(let error):
                        // Check if this is a 401 error with a custom message
                        if let nsError = error as NSError?, nsError.code == 401 {
                            errorMessage = error.localizedDescription
                        } else {
                            errorMessage = error.localizedDescription
                        }
                    default:
                        errorMessage = error.errorDescription ?? "Sign in failed. Please try again."
                    }
                }
            } catch {
                await MainActor.run {
                    isLoading = false
                    errorMessage = error.localizedDescription
                }
            }
        }
    }
}

struct LoginTextFieldStyle: TextFieldStyle {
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

struct CheckboxToggleStyle: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 12) {
            Button(action: { configuration.isOn.toggle() }) {
                Image(systemName: configuration.isOn ? "checkmark.square.fill" : "square")
                    .font(.body)
                    .foregroundColor(configuration.isOn ? .appPrimary : .appMutedForeground)
            }
            configuration.label
        }
    }
}

struct SignUpView: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject var apiService: APIService
    
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var isLoading = false
    @State private var errorMessage: String?
    @State private var acceptedTerms = false
    @State private var acceptedPrivacy = false
    
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 32) {
                    // Header
                    VStack(spacing: 12) {
                        Image(systemName: "person.badge.plus")
                            .font(.system(size: 60))
                            .foregroundColor(.appPrimary)
                        
                        Text("Create Account")
                            .font(.title.weight(.bold))
                            .foregroundColor(.white)
                        
                        Text("Join Roomlet to find your perfect match")
                            .font(.subheadline)
                            .foregroundColor(.appMutedForeground)
                    }
                    .padding(.top, 40)
                    
                    // Form
                    VStack(spacing: 20) {
                        // Name
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Name")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            
                            TextField("Enter your name", text: $name)
                                .textFieldStyle(LoginTextFieldStyle())
                        }
                        
                        // Email
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Email")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            
                            TextField("Enter your email", text: $email)
                                .textFieldStyle(LoginTextFieldStyle())
                                .keyboardType(.emailAddress)
                                .autocapitalization(.none)
                        }
                        
                        // Password
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Password")
                                .font(.subheadline.weight(.medium))
                                .foregroundColor(.white)
                            
                            SecureField("Enter your password", text: $password)
                                .textFieldStyle(LoginTextFieldStyle())
                            
                            Text("8+ characters with at least one letter and one number")
                                .font(.caption2)
                                .foregroundColor(.appMutedForeground)
                                .padding(.top, 2)
                        }
                        
                        // Error message
                        if let error = errorMessage {
                            Text(error)
                                .font(.caption)
                                .foregroundColor(.red)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }
                        
                        // Terms and Privacy Policy Acceptance
                        VStack(alignment: .leading, spacing: 12) {
                            Toggle(isOn: $acceptedTerms) {
                                HStack(spacing: 4) {
                                    Text("I agree to the")
                                        .font(.caption)
                                        .foregroundColor(.appMutedForeground)
                                    Link("Terms of Service", destination: URL(string: "https://roomlet.app/terms")!)
                                        .font(.caption)
                                        .foregroundColor(.appPrimary)
                                }
                            }
                            .toggleStyle(CheckboxToggleStyle())
                            
                            Toggle(isOn: $acceptedPrivacy) {
                                HStack(spacing: 4) {
                                    Text("I agree to the")
                                        .font(.caption)
                                        .foregroundColor(.appMutedForeground)
                                    Link("Privacy Policy", destination: URL(string: "https://roomlet.app/privacy")!)
                                        .font(.caption)
                                        .foregroundColor(.appPrimary)
                                }
                            }
                            .toggleStyle(CheckboxToggleStyle())
                        }
                        .padding(.vertical, 8)
                        
                        // Sign Up Button
                        Button(action: signUp) {
                            if isLoading {
                                ProgressView()
                                    .progressViewStyle(CircularProgressViewStyle(tint: .white))
                            } else {
                                Text("Sign Up")
                                    .font(.headline)
                            }
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 52)
                        .background(LinearGradient.pinkGradient)
                        .foregroundColor(.white)
                        .cornerRadius(26)
                        .disabled(isLoading || name.isEmpty || email.isEmpty || password.isEmpty || !acceptedTerms || !acceptedPrivacy)
                        .opacity((isLoading || name.isEmpty || email.isEmpty || password.isEmpty || !acceptedTerms || !acceptedPrivacy) ? 0.6 : 1)
                    }
                    .padding(.horizontal, 24)
                    .padding(.bottom, 40)
                }
            }
            .background(Color.appBackground)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Cancel") {
                        dismiss()
                    }
                    .foregroundColor(.appPrimary)
                }
            }
        }
    }
    
    private func signUp() {
        isLoading = true
        errorMessage = nil
        
        Task {
            do {
                let _ = try await apiService.signUp(
                    email: email,
                    password: password,
                    name: name,
                    role: "RENTER",
                    phone: nil // Phone is optional for renters
                )
                await MainActor.run {
                    isLoading = false
                    dismiss()
                }
            } catch let error as APIError {
                await MainActor.run {
                    isLoading = false
                    errorMessage = error.errorDescription ?? "Sign up failed. Please try again."
                }
            } catch {
                await MainActor.run {
                    isLoading = false
                    errorMessage = error.localizedDescription
                }
            }
        }
    }
}

#Preview {
    LoginView()
        .environmentObject(APIService.shared)
        .preferredColorScheme(.dark)
}




