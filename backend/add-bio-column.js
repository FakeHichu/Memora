import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function addBioColumn() {
  console.log('🔧 Adding bio column to profiles table...\n');

  try {
    // Check if column exists by trying to select it
    const { error: checkError } = await supabase
      .from('profiles')
      .select('bio')
      .limit(1);

    if (!checkError) {
      console.log('✅ Bio column already exists!');
      return;
    }

    // Column doesn't exist, need to add it via raw SQL
    console.log('Column not found, adding it...');
    console.log('\nPlease run this SQL in your Supabase SQL Editor:');
    console.log('='.repeat(60));
    console.log('ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio text;');
    console.log('='.repeat(60));
    console.log('\nAfter running the SQL, your profile updates will work!\n');

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

addBioColumn();
