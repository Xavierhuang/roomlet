import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-helpers'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { randomUUID } from 'crypto'
import { fileTypeFromBuffer } from 'file-type'
import { rateLimit, rateLimitConfigs } from '@/lib/rate-limit'

// File type configuration
const FILE_TYPE_CONFIG = {
  'id_document': {
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    allowedMagicBytes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    maxSize: 10 * 1024 * 1024, // 10MB for ID documents
  },
  'avatar': {
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedMagicBytes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 5 * 1024 * 1024, // 5MB for avatars
  },
  'banner': {
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedMagicBytes: ['image/jpeg', 'image/png', 'image/webp'],
    maxSize: 10 * 1024 * 1024, // 10MB for banners
  },
  'attachment': {
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    allowedMagicBytes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    maxSize: 5 * 1024 * 1024, // 5MB for attachments
  },
  'task_file': {
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/msword', // .doc
    ],
    allowedMagicBytes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ],
    maxSize: 100 * 1024 * 1024, // 100MB for task files
  },
}


function sanitizeFilename(filename: string): string {
  // Remove path separators and dangerous characters
  return filename
    .replace(/[\/\\]/g, '') // Remove path separators
    .replace(/[<>:"|?*]/g, '') // Remove dangerous characters
    .replace(/\.\./g, '') // Remove parent directory references
    .substring(0, 255) // Limit length
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Rate limiting check
    const rateLimitResponse = await rateLimit(req, rateLimitConfigs.upload, user.id)
    if (rateLimitResponse) {
      return rateLimitResponse
    }

    const formData = await req.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as string // 'id_document' or 'avatar' or 'banner' or 'attachment'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate upload type
    if (!type || !FILE_TYPE_CONFIG[type as keyof typeof FILE_TYPE_CONFIG]) {
      return NextResponse.json(
        { error: 'Invalid upload type. Must be one of: id_document, avatar, banner, attachment, task_file' },
        { status: 400 }
      )
    }

    const config = FILE_TYPE_CONFIG[type as keyof typeof FILE_TYPE_CONFIG]

    // Validate file size based on type
    if (file.size > config.maxSize) {
      const maxSizeMB = (config.maxSize / (1024 * 1024)).toFixed(0)
      return NextResponse.json(
        { error: `File size must be less than ${maxSizeMB}MB for ${type}` },
        { status: 400 }
      )
    }

    // Validate MIME type
    if (!config.allowedMimeTypes.includes(file.type)) {
      return NextResponse.json(
        { 
          error: `Invalid file type for ${type}. Allowed types: ${config.allowedMimeTypes.join(', ')}`,
          receivedType: file.type,
        },
        { status: 400 }
      )
    }

    // Read file buffer for content validation
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // CRITICAL: Validate file content using magic bytes (not just extension/MIME type)
    const fileTypeResult = await fileTypeFromBuffer(buffer)
    
    // For Office files (Excel, Word), file-type might not detect them correctly
    // So we'll use the declared MIME type if file-type doesn't detect it
    let detectedMimeType = file.type
    
    if (fileTypeResult) {
      detectedMimeType = fileTypeResult.mime
    } else if (type === 'task_file') {
      // For task files, if file-type can't detect it, trust the browser's MIME type
      // but only if it's in our allowed list
      if (!config.allowedMimeTypes.includes(file.type)) {
        return NextResponse.json(
          { error: 'Unable to determine file type. File may be corrupted or invalid.' },
          { status: 400 }
        )
      }
      // Use the declared MIME type for Office files
      detectedMimeType = file.type
    } else {
      // For other file types, require detection
      return NextResponse.json(
        { error: 'Unable to determine file type. File may be corrupted or invalid.' },
        { status: 400 }
      )
    }

    // Verify actual file type matches declared MIME type (or is in allowed list for task_file)
    if (!config.allowedMimeTypes.includes(detectedMimeType)) {
      return NextResponse.json(
        { 
          error: `File type mismatch. Detected: ${detectedMimeType}, but ${detectedMimeType} is not allowed for ${type}`,
          detectedType: detectedMimeType,
        },
        { status: 400 }
      )
    }

    // Sanitize original filename
    const sanitizedOriginalName = sanitizeFilename(file.name)

    // Generate random UUID filename (no user ID exposure)
    // For Office files, file-type might not detect extension, so extract from filename
    let fileExtension = 'bin'
    if (fileTypeResult?.ext) {
      fileExtension = fileTypeResult.ext
    } else if (type === 'task_file') {
      // Extract extension from filename for Office files
      const filenameParts = file.name.split('.')
      if (filenameParts.length > 1) {
        const ext = filenameParts[filenameParts.length - 1].toLowerCase()
        // Map common Office extensions
        if (['xls', 'xlsx'].includes(ext)) {
          fileExtension = ext
        } else if (['doc', 'docx'].includes(ext)) {
          fileExtension = ext
        } else if (ext === 'pdf') {
          fileExtension = 'pdf'
        }
      }
    }
    const randomFilename = `${randomUUID()}.${fileExtension}`

    // Store files OUTSIDE public directory for security
    // Files will be served via authenticated API endpoint
    const uploadsDir = join(process.cwd(), 'uploads', type)
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    const filepath = join(uploadsDir, randomFilename)

    // Write file
    await writeFile(filepath, buffer)

    // Return file ID and secure URL
    // Format: type:uuid (e.g., "avatar:550e8400-e29b-41d4-a716-446655440000")
    const fileId = `${type}:${randomFilename.replace(`.${fileExtension}`, '')}`
    
    // Return secure URL that uses authenticated file serving endpoint
    // This maintains backward compatibility while ensuring security
    const secureUrl = `/api/v1/files/${fileId}`

    // For attachment type (room images), create an Attachment record
    let attachmentId: string | undefined
    if (type === 'attachment') {
      const attachment = await prisma.attachment.create({
        data: {
          url: secureUrl,
          filename: sanitizedOriginalName,
          mimeType: detectedMimeType,
          uploadedBy: user.id,
        },
      })
      attachmentId = attachment.id
    }

    return NextResponse.json({
      fileId, // File ID for programmatic access
      attachmentId, // Attachment ID for room listings (only for attachment type)
      url: secureUrl, // Secure URL via authenticated endpoint (backward compatible)
      originalFilename: sanitizedOriginalName,
      size: file.size,
      mimeType: detectedMimeType,
      type: type,
    })
  } catch (error: any) {
    console.error('Error uploading file:', error)
    
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    // Provide more specific error messages
    if (error.code === 'ENOENT') {
      return NextResponse.json(
        { error: 'Failed to create upload directory' },
        { status: 500 }
      )
    }
    
    if (error.code === 'EACCES' || error.code === 'EPERM') {
      return NextResponse.json(
        { error: 'Permission denied. Check file system permissions.' },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}

