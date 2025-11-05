import { createClient, type SupabaseClient } from "@supabase/supabase-js"

let cached: SupabaseClient | null = null

function pickVar(names: string[]) {
  for (const n of names) {
    if (process.env[n]) return process.env[n] as string
  }
  return undefined
}

function init(): SupabaseClient {
  if (cached) return cached

  const url = pickVar([
    "SUPABASE_SUPABASE_URL",
    "SUPABASE_SUPABASE_SUPABASE_NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
  ])

  const anon = pickVar([
    "SUPABASE_SUPABASE_ANON_KEY",
    "SUPABASE_NEXT_PUBLIC_SUPABASE_ANON_KEY_ANON_KEY_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  ])

  if (!url || !anon) {
    throw new Error("Faltan variables de Supabase: URL o ANON_KEY. Revisa tu configuración en Vercel.")
  }

  cached = createClient(url, anon)
  return cached
}

/* Cliente perezoso: NUNCA se crea en build-time */
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_, prop) {
    // @ts-ignore – delegamos al real
    return (init() as any)[prop]
  },
})

/* Service-role (admin) – úsalo DENTRO de los handlers */
export function getSupabaseServiceRoleClient(): SupabaseClient {
  const url = pickVar(["SUPABASE_SUPABASE_URL", "SUPABASE_NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"])
  const serviceKey = process.env.SUPABASE_SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceKey) {
    throw new Error("Falta SUPABASE_SUPABASE_SERVICE_ROLE_KEY o la URL de Supabase.")
  }
  return createClient(url, serviceKey)
}
