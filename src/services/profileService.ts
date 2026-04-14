import { apiService } from '@/lib/supabase/api';
import { User } from '@/types';

/**
 * Profile Service - Handles user profile operations using Supabase
 */

/**
 * Gets the current user's profile
 * @param userId The ID of the user
 * @returns Promise resolving to the user profile
 */
export const getUserProfile = async (userId: string): Promise<User> => {
  try {
    console.log('ProfileService: Getting user profile for ID:', userId);
    const profile = await apiService.getUserProfile(userId);
    console.log('ProfileService: Profile retrieved:', profile);
    return profile as User;
  } catch (error) {
    console.error('ProfileService: Error getting user profile:', error);
    throw error;
  }
};

/**
 * Updates the current user's profile
 * @param userId The ID of the user
 * @param updates The profile updates
 * @returns Promise resolving to the updated user profile
 */
export const updateUserProfile = async (
  userId: string, 
  updates: {
    name?: string;
    email?: string;
    position?: string;
    logoFile?: File;
    logoUrl?: string;
  }
): Promise<User> => {
  try {
    console.log('ProfileService: Updating user profile for ID:', userId, 'Updates:', updates);
    const updatedProfile = await apiService.updateUserProfile(userId, updates);
    console.log('ProfileService: Profile updated:', updatedProfile);
    return updatedProfile as User;
  } catch (error) {
    console.error('ProfileService: Error updating user profile:', error);
    throw error;
  }
};

/**
 * Uploads a logo for the user
 * @param file The logo file to upload
 * @param userId The ID of the user
 * @returns Promise resolving to the logo URL
 */
export const uploadUserLogo = async (file: File, userId: string): Promise<string> => {
  try {
    console.log('ProfileService: Uploading logo for user:', userId);
    const logoUrl = await apiService.uploadLogo(file, userId);
    console.log('ProfileService: Logo uploaded:', logoUrl);
    return logoUrl;
  } catch (error) {
    console.error('ProfileService: Error uploading logo:', error);
    throw error;
  }
};
