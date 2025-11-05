"use server"

import { createSupabaseServerClient, createSupabaseAdminClient, getCurrentUser, isStaff } from "@/src/lib/supabase-server"
import { getTramiteConfig, type TramiteCategoria } from "@/src/config/tramites"
import { notifyPersona } from "@/src/lib/notify"
import { AppError, throwForbidden, throwNotFound, throwUnauthorized } from "@/src/lib/err"
import type { EstadoTramite, TipoDoc, PrioridadSolicitud, EstadoDocumento } from "@/src/lib/types"

// ============================================================================
// TIPOS
// ============================================================================

export interface PersonaInput {
  dni: string
  nombre: string
  apellido?: string
  telefono?: string
  email?: string
}

export interface CrearSolicitudInput {
  categoria: TramiteCategoria
  personaInput: PersonaInput
  datos_adicionales?: Record<string, any>
}

export interface DetalleSolicitud {
  id: string
  numero_expediente: string | null
  persona_id: string
  categoria: string
  estado: EstadoTramite
  prioridad: PrioridadSolicitud
  datos_adicionales: Record<string, any>
  observaciones: string | null
  created_at: string
  updated_at: string
  enviado_at: string | null
  aprobado_at: string | null
  rechazado_at: string | null
  completado_at: string | null
  documentos: Array<{
    id: string
    codigo_documento: TipoDoc
    nombre_archivo: string
    ruta_storage: string
    tipo_mime: string
    tamanio_bytes: number
    estado: EstadoDocumento
    created_at: string
    updated_at: string
  }>
  eventos: Array<{
    id: string
    tipo: string
    descripcion: string | null
    usuario_id: string | null
    metadata: Record<string, any>
    created_at: string
  }>
  personas: {
    id: string
    dni: string
    nombre: string
    apellido: string | null
    telefono: string | null
    email: string | null
    user_id: string | null
  }
}

// ============================================================================
// HELPERS DE AUTORIZACIÓN
// ============================================================================

/**
 * Verifica que el usuario actual es staff, lanza error si no lo es
 */
export async function assertStaff(): Promise<void> {
  const staff = await isStaff()
  if (!staff) {
    throwForbidden("No autorizado. Solo el staff puede realizar esta acción")
  }
}

/**
 * Verifica que el usuario actual es el owner de la solicitud, lanza error si no lo es
 */
export async function assertOwner(solicitudId: string): Promise<void> {
  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const staff = await isStaff()
  if (staff) {
    return // Staff puede hacer de owner
  }

  // Verificar si es el dueño usando server client (respetando RLS)
  const serverClient = await createSupabaseServerClient()
  const { data: solicitud, error } = await serverClient
    .from("solicitudes")
    .select("persona_id, personas!inner(user_id)")
    .eq("id", solicitudId)
    .single()

  if (error || !solicitud) {
    throwNotFound("Solicitud", solicitudId)
  }

  if (solicitud.personas?.user_id !== user.id) {
    throwForbidden("No autorizado. Solo el owner puede realizar esta acción")
  }
}

// ============================================================================
// FUNCIONES AUXILIARES
// ============================================================================

/**
 * Genera un número de expediente con formato CAT-YYYY-######
 * Ejemplo: DIAB-2025-000001, DISC-2025-000001
 * Usa una secuencia incremental basada en la categoría y año
 */
async function generarNumeroExpediente(categoria: TramiteCategoria): Promise<string> {
  const año = new Date().getFullYear()
  // Obtener prefijo de categoría (primeras 4 letras, sin guiones bajos)
  const prefijo = categoria.replace(/_/g, "").substring(0, 4).toUpperCase()

  const adminClient = await createSupabaseAdminClient()

  // Obtener el último número de expediente para esta categoría y año
  const patron = `${prefijo}-${año}-%`
  const { data: ultimaSolicitud } = await adminClient
    .from("solicitudes")
    .select("numero_expediente")
    .like("numero_expediente", patron)
    .order("numero_expediente", { ascending: false })
    .limit(1)
    .single()

  let secuencia = 1
  if (ultimaSolicitud?.numero_expediente) {
    // Extraer la secuencia del último número
    const partes = ultimaSolicitud.numero_expediente.split("-")
    if (partes.length === 3) {
      const ultimaSecuencia = parseInt(partes[2], 10)
      if (!isNaN(ultimaSecuencia)) {
        secuencia = ultimaSecuencia + 1
      }
    }
  }

  return `${prefijo}-${año}-${secuencia.toString().padStart(6, "0")}`
}

/**
 * Obtiene o crea una persona asociada al usuario actual
 */
async function obtenerOcrearPersona(personaInput: PersonaInput): Promise<string> {
  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const serverClient = await createSupabaseServerClient()

  // Intentar obtener persona existente
  const { data: personaExistente } = await serverClient
    .from("personas")
    .select("id")
    .eq("user_id", user.id)
    .single()

  if (personaExistente) {
    // Actualizar datos si es necesario
    await serverClient
      .from("personas")
      .update({
        dni: personaInput.dni,
        nombre: personaInput.nombre,
        apellido: personaInput.apellido,
        telefono: personaInput.telefono,
        email: personaInput.email,
      })
      .eq("id", personaExistente.id)

    return personaExistente.id
  }

  // Crear nueva persona (usar admin client para bypass RLS en creación inicial)
  const adminClient = await createSupabaseAdminClient()
  const { data: nuevaPersona, error } = await adminClient
    .from("personas")
    .insert({
      user_id: user.id,
      dni: personaInput.dni,
      nombre: personaInput.nombre,
      apellido: personaInput.apellido,
      telefono: personaInput.telefono,
      email: personaInput.email,
    })
    .select("id")
    .single()

  if (error || !nuevaPersona) {
    throw AppError.internal(`Error al crear persona: ${error?.message || "Error desconocido"}`)
  }

  return nuevaPersona.id
}

// ============================================================================
// SERVICIOS DE SOLICITUDES
// ============================================================================

/**
 * Crea una nueva solicitud
 * - Crea persona si no existe
 * - Crea solicitud en borrador
 * - Genera número de expediente con formato CAT-YYYY-######
 */
export async function crearSolicitud(
  input: CrearSolicitudInput,
): Promise<{ id: string; numero_expediente: string | null }> {
  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  // Obtener o crear persona
  const persona_id = await obtenerOcrearPersona(input.personaInput)
  const config = getTramiteConfig(input.categoria)

  // Generar número de expediente
  const numero_expediente = await generarNumeroExpediente(input.categoria)

  // Crear solicitud usando server client (respetando RLS)
  const serverClient = await createSupabaseServerClient()
  const { data: solicitud, error } = await serverClient
    .from("solicitudes")
    .insert({
      persona_id,
      categoria: input.categoria,
      estado: "borrador",
      prioridad: "normal",
      datos_adicionales: input.datos_adicionales || {},
      numero_expediente,
    })
    .select("id, numero_expediente")
    .single()

  if (error || !solicitud) {
    throw AppError.internal(`Error al crear solicitud: ${error?.message || "Error desconocido"}`)
  }

  // Crear evento (usar admin client para bypass RLS si es necesario)
  const adminClient = await createSupabaseAdminClient()
  await adminClient.from("eventos").insert({
    solicitud_id: solicitud.id,
    tipo: "creado",
    descripcion: `Solicitud creada para categoría ${config.titulo}`,
    usuario_id: user.id,
  })

  return { id: solicitud.id, numero_expediente: solicitud.numero_expediente }
}

/**
 * Obtiene el detalle completo de una solicitud
 * Incluye documentos y eventos
 */
export async function obtenerSolicitud(id: string): Promise<DetalleSolicitud> {
  // Verificar permisos primero
  await assertOwner(id)

  // Usar admin client solo después de verificar permisos (para obtener datos completos)
  const adminClient = await createSupabaseAdminClient()
  const { data: solicitud, error } = await adminClient
    .from("solicitudes")
    .select(
      `
      *,
      documentos (
        id,
        codigo_documento,
        nombre_archivo,
        ruta_storage,
        tipo_mime,
        tamanio_bytes,
        estado,
        created_at,
        updated_at
      ),
      eventos (
        id,
        tipo,
        descripcion,
        usuario_id,
        metadata,
        created_at
      ),
      personas (
        id,
        dni,
        nombre,
        apellido,
        telefono,
        email,
        user_id
      )
    `,
    )
    .eq("id", id)
    .single()

  if (error || !solicitud) {
    throwNotFound("Solicitud", id)
  }

  return solicitud as DetalleSolicitud
}

/**
 * Envía una solicitud (cambia estado de borrador|observado → pendiente)
 * Solo el owner puede enviar
 * Crea evento tipo 'enviado'
 */
export async function enviarSolicitud(id: string): Promise<void> {
  // Verificar que es el owner
  await assertOwner(id)

  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const adminClient = await createSupabaseAdminClient()

  // Verificar estado actual
  const { data: solicitud, error: fetchError } = await adminClient
    .from("solicitudes")
    .select("estado, numero_expediente")
    .eq("id", id)
    .single()

  if (fetchError || !solicitud) {
    throwNotFound("Solicitud", id)
  }

  const estadoActual = solicitud.estado as EstadoTramite
  if (estadoActual !== "borrador" && estadoActual !== "observado") {
    throw AppError.invalidState(
      `Solo se pueden enviar solicitudes en borrador u observado. Estado actual: ${estadoActual}`,
      { estadoActual, estadosPermitidos: ["borrador", "observado"] },
    )
  }

  // Actualizar estado
  const { error: updateError } = await adminClient
    .from("solicitudes")
    .update({
      estado: "pendiente" as EstadoTramite,
      enviado_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (updateError) {
    throw AppError.internal(`Error al enviar solicitud: ${updateError.message}`)
  }

  // Crear evento
  await adminClient.from("eventos").insert({
    solicitud_id: id,
    tipo: "enviado",
    descripcion: `Solicitud enviada con expediente ${solicitud.numero_expediente}`,
    usuario_id: user.id,
  })

  // Notificar por email (no bloquea si falla)
  notifyPersona(id, "recibido").catch((error) => {
    console.error("[NOTIFY] Error al notificar (no bloqueante):", error)
  })
}

/**
 * Observa una solicitud (solo staff)
 * Cambia estado de pendiente → observado
 * Guarda motivo en eventos y marca observaciones por tipo_doc en metadata
 */
export async function observarSolicitud(id: string, motivo: string, faltantes: string[]): Promise<void> {
  // Verificar que es staff
  await assertStaff()

  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const adminClient = await createSupabaseAdminClient()

  // Verificar estado actual
  const { data: solicitud, error: fetchError } = await adminClient
    .from("solicitudes")
    .select("estado")
    .eq("id", id)
    .single()

  if (fetchError || !solicitud) {
    throwNotFound("Solicitud", id)
  }

  const estadoActual = solicitud.estado as EstadoTramite
  if (estadoActual !== "pendiente") {
    throw AppError.invalidState(`Solo se pueden observar solicitudes en pendiente. Estado actual: ${estadoActual}`, {
      estadoActual,
      estadoRequerido: "pendiente",
    })
  }

  // Construir descripción con faltantes
  const descripcion = faltantes.length > 0
    ? `${motivo}\n\nDocumentos faltantes: ${faltantes.join(", ")}`
    : motivo

  // Actualizar estado
  const { error: updateError } = await adminClient
    .from("solicitudes")
    .update({
      estado: "observado" as EstadoTramite,
      observaciones: descripcion,
    })
    .eq("id", id)

  if (updateError) {
    throw AppError.internal(`Error al observar solicitud: ${updateError.message}`)
  }

  // Crear evento con metadata de documentos faltantes
  await adminClient.from("eventos").insert({
    solicitud_id: id,
    tipo: "observado",
    descripcion,
    usuario_id: user.id,
    metadata: {
      motivo,
      documentos_faltantes: faltantes,
    },
  })

  // Notificar por email (no bloquea si falla)
  notifyPersona(id, "observado").catch((error) => {
    console.error("[NOTIFY] Error al notificar (no bloqueante):", error)
  })
}

/**
 * Aprueba una solicitud (solo staff)
 * Cambia estado de pendiente → aprobado
 * Crea evento tipo 'aprobado'
 */
export async function aprobarSolicitud(id: string): Promise<void> {
  // Verificar que es staff
  await assertStaff()

  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const adminClient = await createSupabaseAdminClient()

  // Verificar estado actual
  const { data: solicitud, error: fetchError } = await adminClient
    .from("solicitudes")
    .select("estado")
    .eq("id", id)
    .single()

  if (fetchError || !solicitud) {
    throwNotFound("Solicitud", id)
  }

  const estadoActual = solicitud.estado as EstadoTramite
  if (estadoActual !== "pendiente") {
    throw AppError.invalidState(`Solo se pueden aprobar solicitudes en pendiente. Estado actual: ${estadoActual}`, {
      estadoActual,
      estadoRequerido: "pendiente",
    })
  }

  // Actualizar estado
  const { error: updateError } = await adminClient
    .from("solicitudes")
    .update({
      estado: "aprobado" as EstadoTramite,
      aprobado_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (updateError) {
    throw AppError.internal(`Error al aprobar solicitud: ${updateError.message}`)
  }

  // Crear evento
  await adminClient.from("eventos").insert({
    solicitud_id: id,
    tipo: "aprobado",
    descripcion: "Solicitud aprobada",
    usuario_id: user.id,
  })

  // Notificar por email (no bloquea si falla)
  notifyPersona(id, "aprobado").catch((error) => {
    console.error("[NOTIFY] Error al notificar (no bloqueante):", error)
  })
}

/**
 * Rechaza una solicitud (solo staff)
 * Cambia estado de pendiente → rechazado
 * Crea evento tipo 'rechazado' con motivo
 */
export async function rechazarSolicitud(id: string, motivo: string): Promise<void> {
  // Verificar que es staff
  await assertStaff()

  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const adminClient = await createSupabaseAdminClient()

  // Verificar estado actual
  const { data: solicitud, error: fetchError } = await adminClient
    .from("solicitudes")
    .select("estado")
    .eq("id", id)
    .single()

  if (fetchError || !solicitud) {
    throwNotFound("Solicitud", id)
  }

  const estadoActual = solicitud.estado as EstadoTramite
  if (estadoActual !== "pendiente") {
    throw AppError.invalidState(`Solo se pueden rechazar solicitudes en pendiente. Estado actual: ${estadoActual}`, {
      estadoActual,
      estadoRequerido: "pendiente",
    })
  }

  // Actualizar estado
  const { error: updateError } = await adminClient
    .from("solicitudes")
    .update({
      estado: "rechazado" as EstadoTramite,
      observaciones: motivo,
      rechazado_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (updateError) {
    throw AppError.internal(`Error al rechazar solicitud: ${updateError.message}`)
  }

  // Crear evento
  await adminClient.from("eventos").insert({
    solicitud_id: id,
    tipo: "rechazado",
    descripcion: motivo,
    usuario_id: user.id,
  })

  // Notificar por email (no bloquea si falla)
  notifyPersona(id, "rechazado").catch((error) => {
    console.error("[NOTIFY] Error al notificar (no bloqueante):", error)
  })
}
