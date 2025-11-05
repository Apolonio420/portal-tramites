import { createClient } from "@supabase/supabase-js"

// Esta función SOLO se ejecuta cuando se llama, NUNCA durante el build
export function createSupabaseClient() {
  const url =
    process.env.SUPABASE_SUPABASE_URL ||
    process.env.SUPABASE_SUPABASE_NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL

  const key =
    process.env.SUPABASE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_NEXT_PUBLIC_SUPABASE_ANON_KEY_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error(`Supabase config missing: URL=${!!url}, KEY=${!!key}`)
  }

  return createClient(url, key)
}

// Service role client
export function createSupabaseServiceClient() {
  const url =
    process.env.SUPABASE_SUPABASE_URL ||
    process.env.SUPABASE_NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL

  const serviceKey = process.env.SUPABASE_SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error(`Supabase service config missing: URL=${!!url}, SERVICE_KEY=${!!serviceKey}`)
  }

  return createClient(url, serviceKey)
}
