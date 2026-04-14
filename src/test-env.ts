// Test environment variables
console.log('Testing environment variables...')
console.log('VITE_SUPABASE_URL:', import.meta.env.VITE_SUPABASE_URL)
console.log('VITE_SUPABASE_ANON_KEY:', import.meta.env.VITE_SUPABASE_ANON_KEY ? 'Present' : 'Missing')

export const testEnv = () => {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  
  if (!url || !key) {
    console.error('❌ Environment variables missing!')
    return false
  }
  
  console.log('✅ Environment variables loaded correctly')
  return true
}
