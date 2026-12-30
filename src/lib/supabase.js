import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://aatvuhalhnrperjrnipd.supabase.co'

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_LwJQ7z0EcDHBQTUi5XlYxw_TeYNVEuQ'

export const INTERNAL_EMAIL_DOMAIN = 'uye.gautech.local'

export function kullaniciAdiToEmail(girdi) {
  const temiz = String(girdi || '').trim().toLowerCase()
  if (!temiz) return ''
  return temiz.includes('@') ? temiz : `${temiz}@${INTERNAL_EMAIL_DOMAIN}`
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  }
})
