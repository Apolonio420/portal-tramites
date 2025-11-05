"use server"

import { createClient } from "@supabase/supabase-js"
import { createServerClient as createSupabaseSSRClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { env, getServerEnv } from "@/src/env"

/**
 * Crea un cliente de Supabase para uso en Server Components, Server Actions y API Routes
 * Maneja cookies automáticamente usando @supabase/ssr con Next.js 15 App Router
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  return createSupabaseSSRClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // El método "setAll" fue llamado desde un Server Component.
          // Esto puede ignorarse si tienes middleware refrescando sesiones de usuario.
        }
      },
    },
  })
}

/**
 * Crea un cliente de Supabase con permisos de administrador (Service Role)
 * ⚠️ SOLO usar en Server Components, Server Actions o API Routes
 * ⚠️ NUNCA usar en componentes cliente
 */
export async function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error(
      "createSupabaseAdminClient() no puede usarse en código cliente. " +
        "Solo está disponible en Server Components, Server Actions o API Routes.",
    )
  }

  const serverEnv = getServerEnv()

  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, serverEnv.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

/**
 * Obtiene el usuario actual autenticado
 * @returns El usuario actual o null si no hay sesión
 */
export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  return user
}

/**
 * Verifica si el usuario actual tiene rol de staff
 * Lee el rol desde app_metadata.roles
 * @returns true si el usuario es staff, false en caso contrario
 */
export async function isStaff(): Promise<boolean> {
  const user = await getCurrentUser()
  if (!user) return false

  // Leer roles desde app_metadata
  const roles = user.app_metadata?.roles as string[] | undefined
  if (!roles || !Array.isArray(roles)) {
    return false
  }

  return roles.includes("staff") || roles.includes("admin")
}

