"use server"

import { createSupabaseAdminClient } from "@/src/lib/supabase-server"
import { getTramiteConfig } from "@/src/config/tramites"
import type { TramiteCategoria } from "@/src/config/tramites"

export interface CrearSolicitudInput {
  persona_id: string
  categoria: TramiteCategoria
  datos_adicionales?: Record<string, any>
}

export interface Solicitud {
  id: string
  numero_expediente: string | null
  persona_id: string
  categoria: string
  estado: string
  prioridad: string
  datos_adicionales: Record<string, any>
  observaciones: string | null
  created_at: string
  updated_at: string
  enviado_at: string | null
  aprobado_at: string | null
  rechazado_at: string | null
}

export async function crearSolicitud(input: CrearSolicitudInput): Promise<{
  success: boolean
  data?: Solicitud
  error?: string
}> {
  try {
    const adminClient = await createSupabaseAdminClient()
    const config = getTramiteConfig(input.categoria)

    // Crear solicitud
    const { data: solicitud, error } = await adminClient
      .from("solicitudes")
      .insert({
        persona_id: input.persona_id,
        categoria: input.categoria,
        estado: "borrador",
        prioridad: "normal",
        datos_adicionales: input.datos_adicionales || {},
      })
      .select()
      .single()

    if (error) {
      console.error("Error creando solicitud:", error)
      return { success: false, error: error.message }
    }

    // Crear evento
    await adminClient.from("eventos").insert({
      solicitud_id: solicitud.id,
      tipo: "creado",
      descripcion: `Solicitud creada para categoría ${config.titulo}`,
    })

    return { success: true, data: solicitud }
  } catch (error: any) {
    console.error("Error inesperado creando solicitud:", error)
    return { success: false, error: error.message || "Error inesperado" }
  }
}

export async function obtenerSolicitud(id: string): Promise<{
  success: boolean
  data?: Solicitud & {
    documentos: Array<{
      id: string
      codigo_documento: string
      nombre_archivo: string
      estado: string
      created_at: string
    }>
    eventos: Array<{
      id: string
      tipo: string
      descripcion: string
      created_at: string
    }>
  }
  error?: string
}> {
  try {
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
          estado,
          created_at
        ),
        eventos (
          id,
          tipo,
          descripcion,
          created_at
        )
      `,
      )
      .eq("id", id)
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true, data: solicitud }
  } catch (error: any) {
    return { success: false, error: error.message || "Error inesperado" }
  }
}

export async function enviarSolicitud(id: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const adminClient = await createSupabaseAdminClient()

    // Generar número de expediente si no existe
    const { data: solicitud } = await adminClient
      .from("solicitudes")
      .select("numero_expediente, categoria")
      .eq("id", id)
      .single()

    let numero_expediente = solicitud?.numero_expediente

    if (!numero_expediente) {
      const { data: numero } = await adminClient.rpc("generar_numero_expediente")
      numero_expediente = numero
    }

    // Actualizar estado
    const { error: updateError } = await adminClient
      .from("solicitudes")
      .update({
        estado: "pendiente",
        numero_expediente,
        enviado_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      return { success: false, error: updateError.message }
    }

    // Crear evento
    await adminClient.from("eventos").insert({
      solicitud_id: id,
      tipo: "enviado",
      descripcion: `Solicitud enviada con expediente ${numero_expediente}`,
    })

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Error inesperado" }
  }
}

export async function observarSolicitud(
  id: string,
  observaciones: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const adminClient = await createSupabaseAdminClient()

    const { error } = await adminClient
      .from("solicitudes")
      .update({
        estado: "observado",
        observaciones,
      })
      .eq("id", id)

    if (error) {
      return { success: false, error: error.message }
    }

    // Crear evento
    await adminClient.from("eventos").insert({
      solicitud_id: id,
      tipo: "observado",
      descripcion: observaciones,
    })

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Error inesperado" }
  }
}

export async function aprobarSolicitud(id: string): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const adminClient = await createSupabaseAdminClient()

    const { error } = await adminClient
      .from("solicitudes")
      .update({
        estado: "aprobado",
        aprobado_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      return { success: false, error: error.message }
    }

    // Crear evento
    await adminClient.from("eventos").insert({
      solicitud_id: id,
      tipo: "aprobado",
      descripcion: "Solicitud aprobada",
    })

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Error inesperado" }
  }
}

export async function rechazarSolicitud(
  id: string,
  motivo: string,
): Promise<{
  success: boolean
  error?: string
}> {
  try {
    const adminClient = await createSupabaseAdminClient()

    const { error } = await adminClient
      .from("solicitudes")
      .update({
        estado: "rechazado",
        observaciones: motivo,
        rechazado_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      return { success: false, error: error.message }
    }

    // Crear evento
    await adminClient.from("eventos").insert({
      solicitud_id: id,
      tipo: "rechazado",
      descripcion: motivo,
    })

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Error inesperado" }
  }
}

