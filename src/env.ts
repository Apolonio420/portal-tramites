import { z } from "zod"

/**
 * Schema de validación para variables de entorno públicas (disponibles en cliente)
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL debe ser una URL válida"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY es requerida"),
})

/**
 * Schema de validación para variables de entorno del servidor (solo disponibles en server)
 * RESEND_API_KEY y RESEND_FROM_EMAIL son opcionales
 */
const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY es requerida"),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().email().optional().or(z.literal("")),
})

/**
 * Validación de variables públicas (build-time y runtime)
 */
function getPublicEnv() {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  })

  if (!parsed.success) {
    const missing = parsed.error.errors.map((e) => e.path.join(".")).join(", ")
    throw new Error(
      `❌ Variables de entorno públicas faltantes o inválidas: ${missing}\n` +
        `Por favor, configure las siguientes variables en su archivo .env.local:\n` +
        `- NEXT_PUBLIC_SUPABASE_URL\n` +
        `- NEXT_PUBLIC_SUPABASE_ANON_KEY`,
    )
  }

  return parsed.data
}

/**
 * Validación de variables del servidor (solo runtime en server)
 * Solo se valida cuando se accede desde código del servidor
 */
function getServerEnvInternal() {
  if (typeof window !== "undefined") {
    throw new Error(
      "❌ Intentando acceder a variables de entorno del servidor desde el cliente. " +
        "SUPABASE_SERVICE_ROLE_KEY solo puede usarse en Server Components, Server Actions o API Routes.",
    )
  }

  const parsed = serverEnvSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  })

  if (!parsed.success) {
    const missing = parsed.error.errors.map((e) => e.path.join(".")).join(", ")
    throw new Error(
      `❌ Variables de entorno del servidor faltantes o inválidas: ${missing}\n` +
        `Por favor, configure las siguientes variables en su archivo .env.local:\n` +
        `- SUPABASE_SERVICE_ROLE_KEY`,
    )
  }

  return parsed.data
}

/**
 * Variables de entorno públicas (disponibles en cliente y servidor)
 * Se valida en build-time y runtime
 */
export const env = getPublicEnv()

/**
 * Variables de entorno del servidor (solo disponibles en servidor)
 * Se valida solo en runtime cuando se accede desde código del servidor
 * 
 * ⚠️ ADVERTENCIA: Nunca usar en componentes cliente o código que se ejecute en el navegador
 */
export function getServerEnv() {
  return getServerEnvInternal()
}

