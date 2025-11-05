#!/usr/bin/env node

/**
 * Script de Smoke Test - Valida el flujo completo del sistema de trámites
 * 
 * Ejecutar: npm run smoke
 * 
 * Requisitos:
 * - Variables de entorno configuradas (.env.local)
 * - Base de datos migrada (supabase/migrations/001_tramites_schema.sql)
 * - Bucket 'tramites' creado en Supabase Storage
 */

import { createClient } from "@supabase/supabase-js"
import { randomUUID } from "crypto"
import * as fs from "fs"
import * as path from "path"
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

// Categoría de prueba
const CATEGORIA_TEST = "DIABETES" as const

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

function logStep(step: number, message: string) {
  log(`\n[Paso ${step}] ${message}`, "cyan")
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
 * Crea un usuario fake en Supabase Auth
 */
async function crearUsuarioFake(): Promise<{ id: string; email: string }> {
  const email = `smoke-test-${Date.now()}@test.osprera.org.ar`
  const password = randomUUID()

  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      name: "Usuario Smoke Test",
    },
  })

  if (error || !data.user) {
    throw new Error(`Error al crear usuario: ${error?.message || "Error desconocido"}`)
  }

  return { id: data.user.id, email }
}

/**
 * Crea un usuario staff fake
 */
async function crearUsuarioStaffFake(): Promise<{ id: string; email: string }> {
  const email = `staff-smoke-test-${Date.now()}@test.osprera.org.ar`
  const password = randomUUID()

  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      name: "Staff Smoke Test",
    },
    app_metadata: {
      roles: ["staff"],
    },
  })

  if (error || !data.user) {
    throw new Error(`Error al crear usuario staff: ${error?.message || "Error desconocido"}`)
  }

  return { id: data.user.id, email }
}

/**
 * Crea una persona asociada a un usuario
 */
async function crearPersona(userId: string, dni: string): Promise<string> {
  const { data, error } = await adminClient
    .from("personas")
    .insert({
      user_id: userId,
      dni,
      nombre: "Juan",
      apellido: "Pérez",
      telefono: "1122334455",
      email: `test-${dni}@test.osprera.org.ar`,
    })
    .select("id")
    .single()

  if (error || !data) {
    throw new Error(`Error al crear persona: ${error?.message || "Error desconocido"}`)
  }

  return data.id
}

/**
 * Crea una solicitud en borrador
 */
async function crearSolicitud(personaId: string, categoria: string): Promise<{ id: string; numero_expediente: string | null }> {
  // Generar número de expediente simple
  const año = new Date().getFullYear()
  const prefijo = categoria.replace(/_/g, "").substring(0, 4).toUpperCase()
  
  // Obtener última secuencia
  const { data: ultimaSolicitud } = await adminClient
    .from("solicitudes")
    .select("numero_expediente")
    .like("numero_expediente", `${prefijo}-${año}-%`)
    .order("numero_expediente", { ascending: false })
    .limit(1)
    .single()

  let secuencia = 1
  if (ultimaSolicitud?.numero_expediente) {
    const partes = ultimaSolicitud.numero_expediente.split("-")
    if (partes.length === 3) {
      const ultimaSecuencia = parseInt(partes[2], 10)
      if (!isNaN(ultimaSecuencia)) {
        secuencia = ultimaSecuencia + 1
      }
    }
  }

  const numero_expediente = `${prefijo}-${año}-${secuencia.toString().padStart(6, "0")}`

  const { data, error } = await adminClient
    .from("solicitudes")
    .insert({
      persona_id: personaId,
      categoria,
      estado: "borrador",
      prioridad: "normal",
      numero_expediente,
      datos_adicionales: {
        provincia: "Buenos Aires",
        delegacion: "Delegación Central",
      },
    })
    .select("id, numero_expediente")
    .single()

  if (error || !data) {
    throw new Error(`Error al crear solicitud: ${error?.message || "Error desconocido"}`)
  }

  return { id: data.id, numero_expediente: data.numero_expediente }
}

/**
 * Crea un archivo PDF fake en memoria (Buffer para Node.js)
 */
function crearPDFFake(nombre: string): { buffer: Buffer; nombre: string; tipo: string; tamanio: number } {
  // Crear contenido PDF mínimo válido
  const pdfContent = Buffer.from(
    "%PDF-1.4\n" +
      "1 0 obj\n" +
      "<< /Type /Catalog /Pages 2 0 R >>\n" +
      "endobj\n" +
      "2 0 obj\n" +
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n" +
      "endobj\n" +
      "3 0 obj\n" +
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\n" +
      "endobj\n" +
      "xref\n" +
      "0 4\n" +
      "0000000000 65535 f \n" +
      "0000000009 00000 n \n" +
      "0000000058 00000 n \n" +
      "0000000115 00000 n \n" +
      "trailer\n" +
      "<< /Size 4 /Root 1 0 R >>\n" +
      "startxref\n" +
      "178\n" +
      "%%EOF",
  )

  return {
    buffer: pdfContent,
    nombre,
    tipo: "application/pdf",
    tamanio: pdfContent.length,
  }
}

/**
 * Sube un documento a Supabase Storage y guarda metadata
 * Usa el admin client directamente para el smoke test (simula el servicio)
 */
async function subirDocumento(
  solicitudId: string,
  tipo: string,
  file: { buffer: Buffer; nombre: string; tipo: string; tamanio: number },
): Promise<{ id: string; signedUrl: string; ruta_storage?: string }> {
  // Validar tamaño (<= 10MB)
  const MAX_SIZE = 10 * 1024 * 1024
  if (file.tamanio > MAX_SIZE) {
    throw new Error(`Archivo excede 10MB: ${(file.tamanio / 1024 / 1024).toFixed(2)}MB`)
  }

  // Validar extensión
  const extension = file.nombre.split(".").pop()?.toLowerCase()
  const allowedExt = ["pdf", "jpg", "jpeg", "png"]
  if (!extension || !allowedExt.includes(extension)) {
    throw new Error(`Extensión no permitida: ${extension}`)
  }

  // Sanitizar nombre
  const sanitizeFilename = (name: string) => {
    return name.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_")
  }

  // Generar path: tramites/${solicitudId}/${uuid}-${sanitize(filename)}
  const uuid = randomUUID()
  const sanitizedFilename = sanitizeFilename(file.nombre)
  const storage_path = `tramites/${solicitudId}/${uuid}-${sanitizedFilename}`

  // Subir a Storage usando Buffer
  const { error: uploadError } = await adminClient.storage
    .from("tramites")
    .upload(storage_path, file.buffer, {
      contentType: file.tipo,
      upsert: false,
    })

  if (uploadError) {
    throw new Error(`Error al subir archivo: ${uploadError.message}`)
  }

  // Guardar metadata
  const { data: documento, error: docError } = await adminClient
    .from("documentos")
    .insert({
      solicitud_id: solicitudId,
      codigo_documento: tipo,
      nombre_archivo: file.nombre,
      ruta_storage: storage_path,
      tipo_mime: file.tipo,
      tamanio_bytes: file.tamanio,
      estado: "pendiente",
    })
    .select("id")
    .single()

  if (docError || !documento) {
    // Limpiar archivo si falla la inserción
    await adminClient.storage.from("tramites").remove([storage_path])
    throw new Error(`Error al registrar documento: ${docError?.message || "Error desconocido"}`)
  }

  // Generar URL firmada válida por 10 minutos
  const { data: signedUrlData, error: signedUrlError } = await adminClient.storage
    .from("tramites")
    .createSignedUrl(storage_path, 10 * 60) // 10 minutos

  if (signedUrlError || !signedUrlData) {
    throw new Error(`Error al generar URL firmada: ${signedUrlError?.message || "Error desconocido"}`)
  }

  return {
    id: documento.id,
    signedUrl: signedUrlData.signedUrl,
    ruta_storage: storage_path, // Para compatibilidad
  }
}

/**
 * Cambia el estado de una solicitud
 */
async function cambiarEstadoSolicitud(
  solicitudId: string,
  nuevoEstado: string,
  observaciones?: string,
  usuarioId?: string,
): Promise<void> {
  const updateData: any = {
    estado: nuevoEstado,
  }

  if (observaciones) {
    updateData.observaciones = observaciones
  }

  if (nuevoEstado === "pendiente") {
    updateData.enviado_at = new Date().toISOString()
  } else if (nuevoEstado === "aprobado") {
    updateData.aprobado_at = new Date().toISOString()
  } else if (nuevoEstado === "rechazado") {
    updateData.rechazado_at = new Date().toISOString()
  }

  const { error } = await adminClient.from("solicitudes").update(updateData).eq("id", solicitudId)

  if (error) {
    throw new Error(`Error al cambiar estado: ${error.message}`)
  }

  // Crear evento
  await adminClient.from("eventos").insert({
    solicitud_id: solicitudId,
    tipo: nuevoEstado,
    descripcion: observaciones || `Estado cambiado a ${nuevoEstado}`,
    usuario_id: usuarioId || null,
  })
}

/**
 * Obtiene el estado actual de una solicitud
 */
async function obtenerEstadoSolicitud(solicitudId: string): Promise<{
  estado: string
  numero_expediente: string | null
  documentos: Array<{ tipo: string; estado: string }>
}> {
  const { data, error } = await adminClient
    .from("solicitudes")
    .select(
      `
      estado,
      numero_expediente,
      documentos (
        codigo_documento,
        estado
      )
    `,
    )
    .eq("id", solicitudId)
    .single()

  if (error || !data) {
    throw new Error(`Error al obtener solicitud: ${error?.message || "Error desconocido"}`)
  }

  return {
    estado: data.estado,
    numero_expediente: data.numero_expediente,
    documentos: data.documentos || [],
  }
}

/**
 * Función principal del smoke test
 */
async function smokeTest() {
  try {
    log("\n🚀 Iniciando Smoke Test del Sistema de Trámites", "cyan")
    log("=" .repeat(60), "cyan")

    let usuarioId: string
    let staffId: string
    let personaId: string
    let solicitudId: string
    let numeroExpediente: string | null = null

    // Paso 1: Crear usuario fake
    logStep(1, "Creando usuario fake...")
    const usuario = await crearUsuarioFake()
    usuarioId = usuario.id
    logSuccess(`Usuario creado: ${usuario.email} (ID: ${usuarioId})`)

    // Paso 2: Crear usuario staff fake
    logStep(2, "Creando usuario staff fake...")
    const staff = await crearUsuarioStaffFake()
    staffId = staff.id
    logSuccess(`Staff creado: ${staff.email} (ID: ${staffId})`)

    // Paso 3: Crear persona asociada
    logStep(3, "Creando persona asociada...")
    const dni = `40${Math.floor(Math.random() * 10000000).toString().padStart(8, "0")}`
    personaId = await crearPersona(usuarioId, dni)
    logSuccess(`Persona creada: DNI ${dni} (ID: ${personaId})`)

    // Paso 4: Crear solicitud en borrador
    logStep(4, "Creando solicitud en borrador...")
    const solicitud = await crearSolicitud(personaId, CATEGORIA_TEST)
    solicitudId = solicitud.id
    numeroExpediente = solicitud.numero_expediente
    logSuccess(`Solicitud creada: ${numeroExpediente} (ID: ${solicitudId})`)

    let estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado}`)

    // Paso 5: Subir documento obligatorio (DNI)
    logStep(5, "Subiendo documento obligatorio (DNI)...")
    const pdfDNI = crearPDFFake("dni.pdf")
    const documentoDNI = await subirDocumento(solicitudId, "dni", pdfDNI)
    logSuccess(`Documento subido: ${documentoDNI.ruta_storage || documentoDNI.signedUrl}`)
    if (documentoDNI.signedUrl) {
      logInfo(`URL firmada: ${documentoDNI.signedUrl.substring(0, 50)}...`)
    }

    estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado} | Documentos: ${estado.documentos.length}`)

    // Paso 6: Enviar solicitud
    logStep(6, "Enviando solicitud...")
    await cambiarEstadoSolicitud(solicitudId, "pendiente", undefined, usuarioId)
    logSuccess("Solicitud enviada")

    estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado} | Expediente: ${estado.numero_expediente}`)

    // Paso 7: Como staff, marcar como observado con faltante
    logStep(7, "Marcando como observado (staff)...")
    const docObligatorio = "pedido_medico" // Un documento obligatorio que falta
    await cambiarEstadoSolicitud(
      solicitudId,
      "observado",
      `Falta el documento: ${docObligatorio}`,
      staffId,
    )
    logSuccess(`Observado con faltante: ${docObligatorio}`)

    estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado}`)

    // Paso 8: Adjuntar documento faltante
    logStep(8, "Adjuntando documento faltante...")
    const pdfPedido = crearPDFFake("pedido_medico.pdf")
    const documentoPedido = await subirDocumento(solicitudId, docObligatorio, pdfPedido)
    logSuccess(`Documento faltante subido: ${documentoPedido.ruta_storage || documentoPedido.signedUrl}`)
    if (documentoPedido.signedUrl) {
      logInfo(`URL firmada: ${documentoPedido.signedUrl.substring(0, 50)}...`)
    }

    estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado} | Documentos: ${estado.documentos.length}`)

    // Paso 9: Volver a enviar
    logStep(9, "Reenviando solicitud...")
    await cambiarEstadoSolicitud(solicitudId, "pendiente", "Documentos faltantes adjuntados", usuarioId)
    logSuccess("Solicitud reenviada")

    estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado}`)

    // Paso 10: Aprobar solicitud (staff)
    logStep(10, "Aprobando solicitud (staff)...")
    await cambiarEstadoSolicitud(solicitudId, "aprobado", "Solicitud aprobada", staffId)
    logSuccess("Solicitud aprobada")

    estado = await obtenerEstadoSolicitud(solicitudId)
    logInfo(`Estado actual: ${estado.estado}`)

    // Resumen final
    log("\n" + "=".repeat(60), "cyan")
    log("📊 RESUMEN FINAL", "cyan")
    log("=".repeat(60), "cyan")
    log(`Número de Expediente: ${estado.numero_expediente}`, "green")
    log(`Estado Final: ${estado.estado}`, "green")
    log(`Documentos Subidos: ${estado.documentos.length}`, "green")
    estado.documentos.forEach((doc) => {
      log(`  - ${doc.tipo}: ${doc.estado}`, "blue")
    })

    log("\n✅ Smoke Test completado exitosamente!", "green")
    log("\n💡 Limpieza: Los usuarios y datos de prueba pueden eliminarse manualmente si es necesario.", "yellow")

    process.exit(0)
  } catch (error: any) {
    logError(`\n❌ Error en Smoke Test: ${error.message}`)
    if (error.stack) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

// Ejecutar smoke test
smokeTest()

