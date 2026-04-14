// Setup Supabase Storage Buckets
import { supabase } from './config';

export const setupStorageBuckets = async () => {
  console.log('Setting up storage buckets...');

  const buckets = [
    {
      name: 'logos',
      public: true,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      fileSizeLimit: 5 * 1024 * 1024 // 5MB
    },
    {
      name: 'recordings',
      public: false,
      allowedMimeTypes: ['audio/mpeg', 'audio/wav', 'audio/mp3'],
      fileSizeLimit: 100 * 1024 * 1024 // 100MB
    },
    {
      name: 'uploads',
      public: false,
      allowedMimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/vnd.ms-excel'],
      fileSizeLimit: 10 * 1024 * 1024 // 10MB
    }
  ];

  for (const bucket of buckets) {
    try {
      // Check if bucket exists
      const { data: existingBucket } = await supabase.storage.getBucket(bucket.name);
      
      if (existingBucket) {
        console.log(`✅ Bucket '${bucket.name}' already exists`);
        continue;
      }

      // Create bucket
      const { data, error } = await supabase.storage.createBucket(bucket.name, {
        public: bucket.public,
        allowedMimeTypes: bucket.allowedMimeTypes,
        fileSizeLimit: bucket.fileSizeLimit
      });

      if (error) {
        console.error(`❌ Failed to create bucket '${bucket.name}':`, error);
      } else {
        console.log(`✅ Created bucket '${bucket.name}'`);
      }
    } catch (error) {
      console.error(`❌ Error setting up bucket '${bucket.name}':`, error);
    }
  }

  console.log('Storage bucket setup complete!');
};

// Auto-setup buckets when this module is imported
setupStorageBuckets().catch(console.error);
