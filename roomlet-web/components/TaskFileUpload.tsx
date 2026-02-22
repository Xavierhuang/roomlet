'use client'

import React, { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { X, Upload, File, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface FileUploadItem {
  id: string
  url: string
  filename: string
  mimeType: string
  size?: number
}

interface TaskFileUploadProps {
  onFilesUploaded: (fileIds: string[]) => void
  maxFiles?: number
  disabled?: boolean
}

export function TaskFileUpload({
  onFilesUploaded,
  maxFiles = 5,
  disabled = false,
}: TaskFileUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploadedFiles, setUploadedFiles] = useState<FileUploadItem[]>([])
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const ALLOWED_TYPES = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel', // .xls
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
    'application/msword', // .doc
  ]

  const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    
    // Validate file count
    if (selectedFiles.length + uploadedFiles.length + files.length > maxFiles) {
      toast.error(`Maximum ${maxFiles} files allowed`)
      return
    }

    // Validate file types and sizes
    const validFiles: File[] = []
    for (const file of files) {
      // Check file type
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`File "${file.name}" is not allowed. Only PDF, Excel (.xls, .xlsx), and Word (.doc, .docx) files are allowed.`)
        continue
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`File "${file.name}" exceeds 100MB limit`)
        continue
      }

      validFiles.push(file)
    }

    setSelectedFiles(prev => [...prev, ...validFiles])
    
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const removeUploadedFile = async (fileId: string) => {
    // Remove from uploaded files list
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId))
    
    // Notify parent of updated file IDs
    const remainingIds = uploadedFiles.filter(f => f.id !== fileId).map(f => f.id)
    onFilesUploaded(remainingIds)
  }

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      return
    }

    setUploading(true)
    const uploadedFileIds: string[] = []

    try {
      // Upload files one by one
      for (const file of selectedFiles) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('type', 'task_file')

        const response = await fetch('/api/v1/upload', {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || `Failed to upload ${file.name}`)
        }

        const data = await response.json()
        // Use attachmentId if available (for task_file type), otherwise use fileId
        const fileId = data.attachmentId || data.fileId
        uploadedFileIds.push(fileId)
        
        setUploadedFiles(prev => [...prev, {
          id: fileId,
          url: data.url,
          filename: data.originalFilename,
          mimeType: data.mimeType,
          size: data.size,
        }])
      }

      setSelectedFiles([])
      toast.success(`Successfully uploaded ${uploadedFileIds.length} file(s)`)
      
      // Notify parent of all uploaded file IDs
      const allFileIds = [...uploadedFiles.map(f => f.id), ...uploadedFileIds]
      onFilesUploaded(allFileIds)
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload files')
    } finally {
      setUploading(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const getFileIcon = (mimeType: string) => {
    if (mimeType === 'application/pdf') return '📄'
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📊'
    if (mimeType.includes('word') || mimeType.includes('document')) return '📝'
    return '📎'
  }

  const totalFiles = selectedFiles.length + uploadedFiles.length

  return (
    <div className="space-y-4">
      <div>
        <Label>Task Files (Optional)</Label>
        <p className="text-sm text-muted-foreground mt-1">
          Upload up to {maxFiles} files (PDF, Excel, or Word documents). Max 100MB per file.
        </p>
      </div>

      <div className="space-y-2">
        {/* Selected files (not yet uploaded) */}
        {selectedFiles.map((file, index) => (
          <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-muted/50">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <File className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeSelectedFile(index)}
              disabled={uploading}
              className="flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}

        {/* Uploaded files */}
        {uploadedFiles.map((file) => (
          <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg bg-green-50 dark:bg-green-950/20">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <span className="text-lg">{getFileIcon(file.mimeType)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.filename}</p>
                {file.size && (
                  <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeUploadedFile(file.id)}
              disabled={uploading}
              className="flex-shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      {totalFiles < maxFiles && (
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.xls,.xlsx,.doc,.docx,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            onChange={handleFileSelect}
            disabled={disabled || uploading}
            className="hidden"
            id="task-file-upload"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || uploading}
            className="flex-1"
          >
            <Upload className="h-4 w-4 mr-2" />
            Select Files
          </Button>
          {selectedFiles.length > 0 && (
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
                  Upload {selectedFiles.length} File{selectedFiles.length > 1 ? 's' : ''}
                </>
              )}
            </Button>
          )}
        </div>
      )}

      {totalFiles >= maxFiles && (
        <p className="text-sm text-muted-foreground">
          Maximum {maxFiles} files reached. Remove a file to add more.
        </p>
      )}
    </div>
  )
}

