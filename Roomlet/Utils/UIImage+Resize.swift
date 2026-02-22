//
//  UIImage+Resize.swift
//  Roomlet
//
//  Created by Weijia Huang on 12/9/25.
//

import UIKit

extension UIImage {
    /// Resizes the image to fit within the specified maximum dimensions while maintaining aspect ratio
    /// - Parameter maxSize: Maximum width and height in points
    /// - Returns: A new resized UIImage, or self if already smaller than maxSize
    func resized(toMaxSize maxSize: CGFloat) -> UIImage {
        let currentSize = max(size.width, size.height)
        
        // If image is already smaller, return original
        if currentSize <= maxSize {
            return self
        }
        
        // Calculate new size maintaining aspect ratio
        let ratio = maxSize / currentSize
        let newWidth = size.width * ratio
        let newHeight = size.height * ratio
        let newSize = CGSize(width: newWidth, height: newHeight)
        
        // Create graphics context
        UIGraphicsBeginImageContextWithOptions(newSize, false, 1.0)
        defer { UIGraphicsEndImageContext() }
        
        // Draw resized image
        draw(in: CGRect(origin: .zero, size: newSize))
        
        return UIGraphicsGetImageFromCurrentImageContext() ?? self
    }
    
    /// Resizes the image to fit within the specified maximum width and height while maintaining aspect ratio
    /// - Parameters:
    ///   - maxWidth: Maximum width in points
    ///   - maxHeight: Maximum height in points
    /// - Returns: A new resized UIImage, or self if already smaller
    func resized(maxWidth: CGFloat, maxHeight: CGFloat) -> UIImage {
        let currentWidth = size.width
        let currentHeight = size.height
        
        // If image is already smaller, return original
        if currentWidth <= maxWidth && currentHeight <= maxHeight {
            return self
        }
        
        // Calculate scale factor to fit within bounds
        let widthRatio = maxWidth / currentWidth
        let heightRatio = maxHeight / currentHeight
        let ratio = min(widthRatio, heightRatio)
        
        let newWidth = currentWidth * ratio
        let newHeight = currentHeight * ratio
        let newSize = CGSize(width: newWidth, height: newHeight)
        
        // Create graphics context
        UIGraphicsBeginImageContextWithOptions(newSize, false, 1.0)
        defer { UIGraphicsEndImageContext() }
        
        // Draw resized image
        draw(in: CGRect(origin: .zero, size: newSize))
        
        return UIGraphicsGetImageFromCurrentImageContext() ?? self
    }
}

