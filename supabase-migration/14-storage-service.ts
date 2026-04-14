// Supabase Storage Service for File Management
// Replace your existing file upload logic with this

import React from 'react'
import { supabase } from '../src/lib/supabase/config'

export class StorageService {
  // Upload file to Supabase Storage
  async uploadFile(
    bucket: string,
    filePath: string,
    file: File,
    options?: {
      cacheControl?: string
      contentType?: string
      upsert?: boolean
    }
  ) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: options?.cacheControl || '3600',
          contentType: options?.contentType || file.type,
          upsert: options?.upsert || false
        })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Upload error:', error)
      throw error
    }
  }

  // Upload admin logo
  async uploadAdminLogo(adminId: string, file: File) {
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${adminId}_${Date.now()}.${fileExt}`
      const filePath = `admin-logos/${fileName}`

      const uploadResult = await this.uploadFile('logos', filePath, file, {
        upsert: true
      })

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('logos')
        .getPublicUrl(filePath)

      return {
        path: filePath,
        url: urlData.publicUrl,
        uploadResult
      }
    } catch (error) {
      console.error('Admin logo upload error:', error)
      throw error
    }
  }

  // Upload call recording
  async uploadCallRecording(recordingId: string, file: File) {
    try {
      const fileExt = file.name.split('.').pop() || 'mp3'
      const fileName = `${recordingId}_${Date.now()}.${fileExt}`
      const filePath = `call-recordings/${fileName}`

      const uploadResult = await this.uploadFile('recordings', filePath, file, {
        contentType: 'audio/mpeg'
      })

      // Get public URL (you might want to make this private)
      const { data: urlData } = supabase.storage
        .from('recordings')
        .getPublicUrl(filePath)

      return {
        path: filePath,
        url: urlData.publicUrl,
        uploadResult
      }
    } catch (error) {
      console.error('Call recording upload error:', error)
      throw error
    }
  }

  // Upload import file (Excel/CSV)
  async uploadImportFile(userId: string, file: File) {
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `import_${userId}_${Date.now()}.${fileExt}`
      const filePath = `imports/${fileName}`

      const uploadResult = await this.uploadFile('uploads', filePath, file, {
        contentType: file.type
      })

      return {
        path: filePath,
        uploadResult
      }
    } catch (error) {
      console.error('Import file upload error:', error)
      throw error
    }
  }

  // Download file
  async downloadFile(bucket: string, filePath: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(filePath)

      if (error) throw error
      return data
    } catch (error) {
      console.error('Download error:', error)
      throw error
    }
  }

  // Get public URL for a file
  getPublicUrl(bucket: string, filePath: string) {
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  // Get signed URL for private files
  async getSignedUrl(bucket: string, filePath: string, expiresIn: number = 3600) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(filePath, expiresIn)

      if (error) throw error
      return data.signedUrl
    } catch (error) {
      console.error('Signed URL error:', error)
      throw error
    }
  }

  // Delete file
  async deleteFile(bucket: string, filePath: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .remove([filePath])

      if (error) throw error
      return data
    } catch (error) {
      console.error('Delete error:', error)
      throw error
    }
  }

  // List files in a bucket
  async listFiles(bucket: string, folder?: string, options?: {
    limit?: number
    offset?: number
    sortBy?: { column: string; order: 'asc' | 'desc' }
  }) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(folder, {
          limit: options?.limit || 100,
          offset: options?.offset || 0,
          sortBy: options?.sortBy || { column: 'name', order: 'asc' }
        })

      if (error) throw error
      return data
    } catch (error) {
      console.error('List files error:', error)
      throw error
    }
  }

  // Move file
  async moveFile(bucket: string, fromPath: string, toPath: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .move(fromPath, toPath)

      if (error) throw error
      return data
    } catch (error) {
      console.error('Move file error:', error)
      throw error
    }
  }

  // Copy file
  async copyFile(bucket: string, fromPath: string, toPath: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .copy(fromPath, toPath)

      if (error) throw error
      return data
    } catch (error) {
      console.error('Copy file error:', error)
      throw error
    }
  }

  // Get file metadata
  async getFileInfo(bucket: string, filePath: string) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list('', {
          search: filePath
        })

      if (error) throw error
      return data.find(file => file.name === filePath.split('/').pop())
    } catch (error) {
      console.error('Get file info error:', error)
      throw error
    }
  }

  // Bulk upload files
  async uploadMultipleFiles(
    bucket: string,
    files: { path: string; file: File }[],
    onProgress?: (completed: number, total: number) => void
  ) {
    const results = []
    let completed = 0

    for (const { path, file } of files) {
      try {
        const result = await this.uploadFile(bucket, path, file)
        results.push({ path, success: true, result })
      } catch (error) {
        results.push({ path, success: false, error })
      }

      completed++
      if (onProgress) {
        onProgress(completed, files.length)
      }
    }

    return results
  }

  // Create bucket (admin function)
  async createBucket(bucketName: string, options?: {
    public?: boolean
    allowedMimeTypes?: string[]
    fileSizeLimit?: number
  }) {
    try {
      const { data, error } = await supabase.storage.createBucket(bucketName, {
        public: options?.public || false,
        allowedMimeTypes: options?.allowedMimeTypes,
        fileSizeLimit: options?.fileSizeLimit
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Create bucket error:', error)
      throw error
    }
  }

  // Get bucket details
  async getBucket(bucketName: string) {
    try {
      const { data, error } = await supabase.storage.getBucket(bucketName)
      if (error) throw error
      return data
    } catch (error) {
      console.error('Get bucket error:', error)
      throw error
    }
  }

  // List all buckets
  async listBuckets() {
    try {
      const { data, error } = await supabase.storage.listBuckets()
      if (error) throw error
      return data
    } catch (error) {
      console.error('List buckets error:', error)
      throw error
    }
  }

  // Update bucket
  async updateBucket(bucketName: string, options: {
    public?: boolean
    allowedMimeTypes?: string[]
    fileSizeLimit?: number
  }) {
    try {
      const { data, error } = await supabase.storage.updateBucket(bucketName, options)
      if (error) throw error
      return data
    } catch (error) {
      console.error('Update bucket error:', error)
      throw error
    }
  }

  // Delete bucket
  async deleteBucket(bucketName: string) {
    try {
      const { data, error } = await supabase.storage.deleteBucket(bucketName)
      if (error) throw error
      return data
    } catch (error) {
      console.error('Delete bucket error:', error)
      throw error
    }
  }
}

// React hook for file uploads
export const useFileUpload = () => {
  const [uploading, setUploading] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const [error, setError] = React.useState<string | null>(null)
  const storageService = React.useRef(new StorageService())

  const uploadFile = async (
    bucket: string,
    filePath: string,
    file: File,
    options?: any
  ) => {
    setUploading(true)
    setError(null)
    setProgress(0)

    try {
      const result = await storageService.current.uploadFile(bucket, filePath, file, options)
      setProgress(100)
      return result
    } catch (error: any) {
      setError(error.message)
      throw error
    } finally {
      setUploading(false)
    }
  }

  const uploadMultipleFiles = async (
    bucket: string,
    files: { path: string; file: File }[]
  ) => {
    setUploading(true)
    setError(null)
    setProgress(0)

    try {
      const results = await storageService.current.uploadMultipleFiles(
        bucket,
        files,
        (completed, total) => {
          setProgress((completed / total) * 100)
        }
      )
      return results
    } catch (error: any) {
      setError(error.message)
      throw error
    } finally {
      setUploading(false)
    }
  }

  return {
    uploading,
    progress,
    error,
    uploadFile,
    uploadMultipleFiles,
    storageService: storageService.current
  }
}

// React component for file upload
export const FileUploadComponent: React.FC<{
  bucket: string
  onUploadComplete: (result: any) => void
  accept?: string
  multiple?: boolean
  maxSize?: number
}> = ({ bucket, onUploadComplete, accept, multiple = false, maxSize = 10 * 1024 * 1024 }) => {
  const { uploading, progress, error, uploadFile, uploadMultipleFiles } = useFileUpload()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return

    // Validate file sizes
    const oversizedFiles = files.filter(file => file.size > maxSize)
    if (oversizedFiles.length > 0) {
      alert(`Some files are too large. Maximum size is ${maxSize / 1024 / 1024}MB`)
      return
    }

    try {
      if (multiple && files.length > 1) {
        const fileUploads = files.map(file => ({
          path: `${Date.now()}_${file.name}`,
          file
        }))
        const results = await uploadMultipleFiles(bucket, fileUploads)
        onUploadComplete(results)
      } else {
        const file = files[0]
        const filePath = `${Date.now()}_${file.name}`
        const result = await uploadFile(bucket, filePath, file)
        onUploadComplete(result)
      }
    } catch (error) {
      console.error('Upload failed:', error)
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileSelect}
          disabled={uploading}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
      </div>

      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-gray-600">
            <span>Uploading...</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="text-red-600 text-sm">
          Error: {error}
        </div>
      )}
    </div>
  )
}

export const storageService = new StorageService()
export default storageService
