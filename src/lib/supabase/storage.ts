// Supabase Storage Service for File Management
import { supabase } from './config';

export class StorageService {
  // Ensure bucket exists, create if it doesn't
  async ensureBucketExists(bucketName: string, options?: {
    public?: boolean
    allowedMimeTypes?: string[]
    fileSizeLimit?: number
  }) {
    try {
      const { data: existingBucket } = await supabase.storage.getBucket(bucketName);
      if (existingBucket) {
        return existingBucket;
      }

      // Create bucket if it doesn't exist
      const { data, error } = await supabase.storage.createBucket(bucketName, {
        public: options?.public || false,
        allowedMimeTypes: options?.allowedMimeTypes,
        fileSizeLimit: options?.fileSizeLimit
      });

      if (error) {
        console.warn(`Could not create bucket '${bucketName}':`, error);
        // Don't throw error, bucket might exist but we can't access it
      }

      return data;
    } catch (error) {
      console.warn(`Error checking/creating bucket '${bucketName}':`, error);
      // Don't throw error, proceed with upload attempt
    }
  }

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
      console.log('Starting admin logo upload for:', adminId);
      const fileExt = file.name.split('.').pop()
      const fileName = `${adminId}_${Date.now()}.${fileExt}`
      const filePath = `admin-logos/${fileName}`

      console.log('Upload path:', filePath);

      // Try to upload directly first
      const uploadResult = await this.uploadFile('logos', filePath, file, {
        upsert: true
      })

      console.log('Upload successful:', uploadResult);

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('logos')
        .getPublicUrl(filePath)

      console.log('Public URL generated:', urlData.publicUrl);

      return {
        path: filePath,
        url: urlData.publicUrl,
        uploadResult
      }
    } catch (error) {
      console.error('Admin logo upload error:', error)
      // Return a placeholder URL instead of throwing
      return {
        path: '',
        url: '/placeholder-logo.png',
        uploadResult: null
      }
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

export const storageService = new StorageService()
export default storageService
