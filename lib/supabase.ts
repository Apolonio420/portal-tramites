import { createBrowserClient, createServerClient } from "@supabase/ssr"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { env, getServerEnv } from "@/src/env"

// Browser client for client-side operations
export function createClient() {
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

export async function createServerSupabaseClient() {
  const { cookies } = await import("next/headers")
  const cookieStore = await cookies()

  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // The "setAll" method was called from a Server Component.
          // This can be ignored if you have middleware refreshing user sessions.
        }
      },
    },
  })
}

// Legacy compatibility function for existing code
export function getSupabaseClient() {
  return createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

// Service role client for admin operations
// ⚠️ ADVERTENCIA: Solo usar en Server Components, Server Actions o API Routes
// ⚠️ NUNCA usar en componentes cliente
export function getSupabaseServiceRoleClient() {
  // Esta función requiere validación en runtime, pero mantenemos compatibilidad
  // Se recomienda usar createSupabaseAdminClient() de lib/supabase-server.ts
  if (typeof window !== "undefined") {
    throw new Error(
      "getSupabaseServiceRoleClient() no puede usarse en código cliente. " +
        "Use createSupabaseAdminClient() desde lib/supabase-server.ts en Server Actions/Components.",
    )
  }

  const serverEnv = getServerEnv()
  return createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SERVICE_ROLE_KEY)
}

// Default export for backward compatibility
export let supabase: any
try {
  supabase = getSupabaseClient()
} catch (error) {
  console.error("Failed to initialize default Supabase client:", error)
  supabase = null
}

export default supabase
