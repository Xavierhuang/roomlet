'use client'

import React, { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { X, Upload, Image as ImageIcon, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Image from 'next/image'

interface ImageUploadItem {
  id: string
  url: string
  filename: string
}

interface ImageUploadProps {
  onImagesUploaded: (imageIds: string[]) => void
  maxImages?: number
  disabled?: boolean
}

export function ImageUpload({
  onImagesUploaded,
  maxImages = 10,
  disabled = false,
}: ImageUploadProps) {
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [uploadedImages, setUploadedImages] = useState<ImageUploadItem[]>([])
  const [uploading, setUploading] = useState(false)
  const [previews, setPreviews] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB per image (attachment type limit)

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    // Validate file count
    if (selectedImages.length + uploadedImages.length + files.length > maxImages) {
      toast.error(`Maximum ${maxImages} images allowed`)
      return
    }

    // Validate file types and sizes
    const validImages: File[] = []
    const newPreviews: string[] = []
    
    for (const file of files) {
      // Check if it's an image
      if (!file.type.startsWith('image/')) {
        toast.error(`File "${file.name}" is not an image`)
        continue
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`Image "${file.name}" exceeds 5MB limit`)
        continue
      }

      validImages.push(file)
      
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreviews(prev => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    }

    setSelectedImages(prev => [...prev, ...validImages])
    
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeSelectedImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index))
    setPreviews(prev => prev.filter((_, i) => i !== index))
  }

  const removeUploadedImage = async (imageId: string) => {
    // Remove from uploaded images list
    setUploadedImages(prev => prev.filter(img => img.id !== imageId))
    
    // Notify parent of updated image IDs
    const remainingIds = uploadedImages.filter(img => img.id !== imageId).map(img => img.id)
    onImagesUploaded(remainingIds)
  }

  const handleUpload = async () => {
    if (selectedImages.length === 0) {
      return
    }

    setUploading(true)
    const uploadedImageIds: string[] = []

    try {
      // Upload images one by one
      for (const image of selectedImages) {
        const formData = new FormData()
        formData.append('file', image)
        formData.append('type', 'attachment')

        const response = await fetch('/api/v1/upload', {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || `Failed to upload ${image.name}`)
        }

        const data = await response.json()
        const imageId = data.attachmentId || data.fileId
        uploadedImageIds.push(imageId)
        
        setUploadedImages(prev => [...prev, {
          id: imageId,
          url: data.url,
          filename: data.originalFilename || image.name,
        }])
      }

      setSelectedImages([])
      setPreviews([])
      toast.success(`Successfully uploaded ${uploadedImageIds.length} image(s)`)
      
      // Notify parent of all uploaded image IDs
      const allImageIds = [...uploadedImages.map(img => img.id), ...uploadedImageIds]
      onImagesUploaded(allImageIds)
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload images')
    } finally {
      setUploading(false)
    }
  }

  const totalImages = selectedImages.length + uploadedImages.length

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {/* Selected images (not yet uploaded) */}
        {selectedImages.map((image, index) => (
          <div key={index} className="relative group border rounded-lg overflow-hidden aspect-square bg-muted">
            <Image
              src={previews[index] || URL.createObjectURL(image)}
              alt={image.name}
              fill
              className="object-cover"
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => removeSelectedImage(index)}
              disabled={uploading}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate">
              {image.name}
            </div>
          </div>
        ))}

        {/* Uploaded images */}
        {uploadedImages.map((image) => (
          <div key={image.id} className="relative group border rounded-lg overflow-hidden aspect-square bg-muted">
            <Image
              src={image.url}
              alt={image.filename}
              fill
              className="object-cover"
            />
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => removeUploadedImage(image.id)}
              disabled={uploading}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="absolute bottom-0 left-0 right-0 bg-green-500/80 text-white text-xs p-1 text-center">
              Uploaded
            </div>
          </div>
        ))}

        {/* Upload button */}
        {totalImages < maxImages && (
          <div className="border-2 border-dashed rounded-lg aspect-square flex items-center justify-center bg-muted/50 hover:bg-muted transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageSelect}
              disabled={disabled || uploading}
              className="hidden"
              id="image-upload"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || uploading}
              className="flex flex-col items-center gap-2 h-full w-full border-0"
            >
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm">Add Photos</span>
              <span className="text-xs text-muted-foreground">
                {totalImages} / {maxImages}
              </span>
            </Button>
          </div>
        )}
      </div>

      {selectedImages.length > 0 && (
        <div className="flex justify-end">
          <Button
            type="button"
            onClick={handleUpload}
            disabled={disabled || uploading}
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload {selectedImages.length} Image{selectedImages.length > 1 ? 's' : ''}
              </>
            )}
          </Button>
        </div>
      )}

      {totalImages >= maxImages && (
        <p className="text-sm text-muted-foreground text-center">
          Maximum {maxImages} images reached. Remove an image to add more.
        </p>
      )}
    </div>
  )
}

