#!/usr/bin/env node

/**
 * Add is_paid column to service_types table
 * This script manually adds the is_paid column and updates the data
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env.local') });

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('🔧 Adding is_paid column to service_types table...');

async function addIsPaidColumn() {
  try {
    // First, let's check current service types
    console.log('\n📋 Current service types:');
    const { data: currentTypes, error: fetchError } = await supabase
      .from('service_types')
      .select('*');
    
    if (fetchError) {
      console.error('❌ Error fetching service types:', fetchError);
      return;
    }
    
    console.table(currentTypes);
    
    // Check if is_paid column already exists
    const hasIsPaidColumn = currentTypes.length > 0 && 'is_paid' in currentTypes[0];
    
    if (hasIsPaidColumn) {
      console.log('✅ is_paid column already exists');
    } else {
      console.log('⚠️  is_paid column does not exist - you need to add it manually in Supabase SQL Editor');
      console.log('\n📝 Run this SQL in Supabase SQL Editor:');
      console.log('ALTER TABLE public.service_types ADD COLUMN is_paid BOOLEAN DEFAULT FALSE;');
      console.log('\n🔄 After adding the column, run this script again to update the data.');
      return;
    }
    
    // Update training to be paid
    console.log('\n🔄 Setting training as paid service...');
    const { error: updateTrainingError } = await supabase
      .from('service_types')
      .update({ is_paid: true })
      .eq('id', 'training');
    
    if (updateTrainingError) {
      console.error('❌ Error updating training service:', updateTrainingError);
      return;
    }
    
    // Update all others to be free
    console.log('🔄 Setting other services as free...');
    const { error: updateOthersError } = await supabase
      .from('service_types')
      .update({ is_paid: false })
      .neq('id', 'training');
    
    if (updateOthersError) {
      console.error('❌ Error updating other services:', updateOthersError);
      return;
    }
    
    // Verify the changes
    console.log('\n✅ Verifying changes:');
    const { data: updatedTypes, error: verifyError } = await supabase
      .from('service_types')
      .select('*')
      .order('is_paid', { ascending: false });
    
    if (verifyError) {
      console.error('❌ Error verifying changes:', verifyError);
      return;
    }
    
    console.table(updatedTypes);
    
    console.log('\n🎉 Successfully updated service types!');
    console.log('📊 Summary:');
    console.log(`   • Paid services: ${updatedTypes.filter(t => t.is_paid).length}`);
    console.log(`   • Free services: ${updatedTypes.filter(t => !t.is_paid).length}`);
    
  } catch (error) {
    console.error('❌ Script failed:', error);
  }
}

addIsPaidColumn();
