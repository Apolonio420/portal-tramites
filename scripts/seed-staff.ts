#!/usr/bin/env node

/**
 * Script de Seeding - Crea usuario staff para desarrollo/testing
 * 
 * Ejecutar: npm run seed:staff
 * 
 * Requisitos:
 * - Variables de entorno configuradas (.env.local)
 * - SUPABASE_SERVICE_ROLE_KEY con permisos de admin
 * 
 * Este script es idempotente: si el usuario ya existe, lo actualiza.
 */

import { createClient } from "@supabase/supabase-js"
import { randomUUID } from "crypto"
import { config } from "dotenv"

// Cargar variables de entorno
config({ path: ".env.local" })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("❌ Error: Variables de entorno faltantes")
  console.error("Se requieren: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

// Crear cliente admin
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Email del usuario staff (fijo para desarrollo/testing)
// Patrón: staff-smoke-{timestamp}@test.osprera.org.ar pero este script crea uno fijo
const STAFF_EMAIL = "staff-smoke-test@test.osprera.org.ar"
const STAFF_PASSWORD = process.env.STAFF_TEST_PASSWORD || `staff-${randomUUID()}`

// Colores para console
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
}

function log(message: string, color: keyof typeof colors = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logSuccess(message: string) {
  log(`✅ ${message}`, "green")
}

function logError(message: string) {
  log(`❌ ${message}`, "red")
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, "blue")
}

/**
 * Busca un usuario por email
 */
async function buscarUsuarioPorEmail(email: string): Promise<{ id: string; email: string } | null> {
  const { data, error } = await adminClient.auth.admin.listUsers()

  if (error) {
    throw new Error(`Error al buscar usuarios: ${error.message}`)
  }

  const usuario = data.users.find((u) => u.email === email)
  if (!usuario) {
    return null
  }

  return { id: usuario.id, email: usuario.email! }
}

/**
 * Crea o actualiza usuario staff
 */
async function asegurarUsuarioStaff(): Promise<void> {
  try {
    log("\n🔧 Iniciando seeding de usuario staff...", "cyan")

    // Buscar usuario existente
    const usuarioExistente = await buscarUsuarioPorEmail(STAFF_EMAIL)

    if (usuarioExistente) {
      logInfo(`Usuario encontrado: ${STAFF_EMAIL} (ID: ${usuarioExistente.id})`)

      // Actualizar usuario existente
      const { data: updatedUser, error: updateError } = await adminClient.auth.admin.updateUserById(
        usuarioExistente.id,
        {
          app_metadata: {
            roles: ["admin"],
          },
          email_confirm: true,
        },
      )

      if (updateError) {
        throw new Error(`Error al actualizar usuario: ${updateError.message}`)
      }

      logSuccess(`Usuario actualizado: ${updatedUser.user.email}`)
      logInfo(`Roles configurados: ${JSON.stringify(updatedUser.user.app_metadata?.roles)}`)

      // Verificar que raw_app_meta_data tiene los roles correctos
      const { data: allUsers } = await adminClient.auth.admin.listUsers()
      const user = allUsers.users.find((u) => u.id === usuarioExistente.id)

      if (user) {
        const rawRoles = (user as any).raw_app_meta_data?.roles
        logInfo(`raw_app_meta_data.roles: ${JSON.stringify(rawRoles)}`)

        if (!rawRoles || !rawRoles.includes("admin")) {
          logError("⚠️  ADVERTENCIA: raw_app_meta_data.roles no está configurado correctamente")
          logInfo("Puede ser necesario actualizar manualmente en Supabase Dashboard")
        } else {
          logSuccess("raw_app_meta_data.roles configurado correctamente")
        }
      }
    } else {
      logInfo(`Usuario no encontrado, creando nuevo usuario: ${STAFF_EMAIL}`)

      // Crear nuevo usuario
      const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
        email: STAFF_EMAIL,
        password: STAFF_PASSWORD,
        email_confirm: true,
        user_metadata: {
          name: "Staff Smoke Test",
        },
        app_metadata: {
          roles: ["admin"],
        },
      })

      if (createError) {
        throw new Error(`Error al crear usuario: ${createError.message}`)
      }

      logSuccess(`Usuario creado: ${newUser.user.email}`)
      logInfo(`ID: ${newUser.user.id}`)
      logInfo(`Roles configurados: ${JSON.stringify(newUser.user.app_metadata?.roles)}`)

      // Verificar raw_app_meta_data
      const { data: allUsers } = await adminClient.auth.admin.listUsers()
      const user = allUsers.users.find((u) => u.id === newUser.user.id)

      if (user) {
        const rawRoles = (user as any).raw_app_meta_data?.roles
        logInfo(`raw_app_meta_data.roles: ${JSON.stringify(rawRoles)}`)

        if (!rawRoles || !rawRoles.includes("admin")) {
          logError("⚠️  ADVERTENCIA: raw_app_meta_data.roles no está configurado correctamente")
          logInfo("Puede ser necesario actualizar manualmente en Supabase Dashboard")
        } else {
          logSuccess("raw_app_meta_data.roles configurado correctamente")
        }
      }

      if (!process.env.STAFF_TEST_PASSWORD) {
        logInfo(`Contraseña generada: ${STAFF_PASSWORD}`)
        logInfo("💡 Para usar una contraseña fija, configura STAFF_TEST_PASSWORD en .env.local")
      }
    }

    log("\n✅ Seeding completado exitosamente!", "green")
    logInfo(`Email: ${STAFF_EMAIL}`)
    logInfo("Este usuario puede usarse para testing y desarrollo")

    process.exit(0)
  } catch (error: any) {
    logError(`\n❌ Error en seeding: ${error.message}`)
    if (error.stack) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

// Ejecutar seeding
asegurarUsuarioStaff()

