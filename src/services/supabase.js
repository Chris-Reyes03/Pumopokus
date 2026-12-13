import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const enabled = import.meta.env.MODE !== 'test' && Boolean(url && anonKey)

export const supabase = enabled ? createClient(url, anonKey) : null
export const isCloudEnabled = enabled
