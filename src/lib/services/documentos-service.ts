"use server"

import { createSupabaseServerClient, createSupabaseAdminClient, getCurrentUser, isStaff } from "@/src/lib/supabase-server"
import { assertOwner } from "@/src/lib/services/solicitudes-service"
import { AppError, throwUnauthorized, throwForbidden, throwNotFound, throwValidation } from "@/src/lib/err"
import type { EstadoTramite, TipoDoc, EstadoDocumento } from "@/src/lib/types"
import { randomUUID } from "crypto"

// ============================================================================
// TIPOS
// ============================================================================

export interface SubirDocumentoResult {
  id: string
  signedUrl: string
}

// ============================================================================
// CONSTANTES DE VALIDACIÓN
// ============================================================================

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10MB
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"]
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
]

// ============================================================================
// FUNCIONES AUXILIARES
// ============================================================================

/**
 * Sanitiza el nombre de archivo para evitar caracteres peligrosos
 */
function sanitizeFilename(filename: string): string {
  // Remover ruta si existe
  const basename = filename.split("/").pop() || filename.split("\\").pop() || filename

  // Remover caracteres peligrosos y espacios
  return basename
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .replace(/^_+|_+$/g, "")
    .substring(0, 255) // Limitar longitud
}

/**
 * Obtiene la extensión del archivo desde el nombre
 */
function getFileExtension(filename: string): string {
  const parts = filename.split(".")
  if (parts.length < 2) return ""
  return parts[parts.length - 1].toLowerCase()
}

/**
 * Valida extensión y tamaño del archivo
 */
function validateFile(file: File | Blob, filename: string): { valido: boolean; error?: string } {
  // Validar tamaño
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valido: false,
      error: `El archivo excede el tamaño máximo de 10MB. Tamaño actual: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
    }
  }

  if (file.size === 0) {
    return { valido: false, error: "El archivo está vacío" }
  }

  // Validar extensión
  const extension = getFileExtension(filename)
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return {
      valido: false,
      error: `Extensión no permitida. Extensiones permitidas: ${ALLOWED_EXTENSIONS.join(", ")}`,
    }
  }

  // Validar MIME type si está disponible (File tiene type, Blob puede no tenerlo)
  if (file instanceof File && file.type) {
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return {
        valido: false,
        error: `Tipo MIME no permitido. Tipos permitidos: ${ALLOWED_MIME_TYPES.join(", ")}`,
      }
    }
  }

  return { valido: true }
}

/**
 * Hook placeholder para validar contenido del documento
 * Por ahora solo marca valido = null
 */
function validateDocumentContent(file: File | Blob, mimeType: string): { valido: boolean | null; error?: string } {
  // TODO: Implementar validación de contenido real (verificar que es PDF válido, imagen válida, etc.)
  // Por ahora solo retorna null para indicar que no se validó
  return { valido: null }
}

/**
 * Convierte File/Blob a ArrayBuffer para subir a Supabase Storage
 */
async function fileToArrayBuffer(file: File | Blob): Promise<ArrayBuffer> {
  return await file.arrayBuffer()
}

/**
 * Obtiene el nombre del archivo desde File o un nombre por defecto
 */
function getFileName(file: File | Blob, defaultName: string = "documento"): string {
  if (file instanceof File) {
    return file.name || defaultName
  }
  return defaultName
}

/**
 * Obtiene el MIME type desde File o infiere desde extensión
 */
function getMimeType(file: File | Blob, filename: string): string {
  if (file instanceof File && file.type) {
    return file.type
  }

  // Inferir MIME type desde extensión
  const extension = getFileExtension(filename)
  switch (extension) {
    case "pdf":
      return "application/pdf"
    case "jpg":
    case "jpeg":
      return "image/jpeg"
    case "png":
      return "image/png"
    default:
      return "application/octet-stream"
  }
}

// ============================================================================
// SERVICIOS DE DOCUMENTOS
// ============================================================================

/**
 * Crea una URL firmada temporal para un archivo en Storage
 * @param storage_path Ruta del archivo en Storage
 * @param minutes Minutos de validez (default: 10)
 */
export async function createSignedUrl(storage_path: string, minutes: number = 10): Promise<string> {
  const adminClient = await createSupabaseAdminClient()
  const expiresIn = minutes * 60 // Convertir minutos a segundos

  const { data, error } = await adminClient.storage.from("tramites").createSignedUrl(storage_path, expiresIn)

  if (error || !data) {
    throw AppError.internal(`Error al generar URL firmada: ${error?.message || "Error desconocido"}`)
  }

  return data.signedUrl
}

/**
 * Sube un documento a Supabase Storage y guarda metadata en la base de datos
 * 
 * @param solicitudId ID de la solicitud
 * @param file Archivo File o Blob (también acepta Buffer indirectamente vía Blob)
 * @param tipo Tipo de documento (codigo_documento)
 * 
 * Validaciones:
 * - Extensión: pdf, jpg, jpeg, png
 * - Tamaño: <= 10MB
 * - Permisos: owner de la solicitud o staff
 * 
 * Path: tramites/${solicitudId}/${uuid}-${sanitize(filename)}
 * 
 * @returns { id, signedUrl } con URL firmada válida por 10 minutos
 */
export async function subirDocumento({
  solicitudId,
  file,
  tipo,
}: {
  solicitudId: string
  file: File | Blob
  tipo: string
}): Promise<SubirDocumentoResult> {
  // Verificar permisos (owner o staff)
  await assertOwner(solicitudId)

  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  // Obtener nombre del archivo
  const filename = getFileName(file, `documento-${tipo}`)
  const sanitizedFilename = sanitizeFilename(filename)

  // Validar archivo
  const validacion = validateFile(file, filename)
  if (!validacion.valido) {
    throwValidation(validacion.error || "Archivo no válido")
  }

  // Validar contenido (placeholder)
  const mimeType = getMimeType(file, filename)
  const contentValidation = validateDocumentContent(file, mimeType)
  if (contentValidation.valido === false) {
    throwValidation(contentValidation.error || "Contenido del archivo no válido")
  }

  // Generar path único: tramites/${solicitudId}/${uuid}-${sanitize(filename)}
  const uuid = randomUUID()
  const storage_path = `tramites/${solicitudId}/${uuid}-${sanitizedFilename}`

  // Convertir File/Blob a ArrayBuffer para subir
  const arrayBuffer = await fileToArrayBuffer(file)

  // Subir archivo a Supabase Storage (usar admin client solo en server)
  const adminClient = await createSupabaseAdminClient()
  const { data: uploadData, error: uploadError } = await adminClient.storage
    .from("tramites")
    .upload(storage_path, arrayBuffer, {
      contentType: mimeType,
      upsert: false,
    })

  if (uploadError) {
    throw AppError.internal(`Error al subir archivo: ${uploadError.message}`)
  }

  // Guardar metadata en base de datos
  const { data: documento, error: docError } = await adminClient
    .from("documentos")
    .insert({
      solicitud_id: solicitudId,
      codigo_documento: tipo as TipoDoc,
      nombre_archivo: filename, // Nombre original
      ruta_storage: storage_path, // Path completo en Storage
      tipo_mime: mimeType,
      tamanio_bytes: file.size,
      estado: "pendiente" as EstadoDocumento,
    })
    .select("id")
    .single()

  if (docError || !documento) {
    // Si falla la inserción, eliminar el archivo subido
    try {
      await adminClient.storage.from("tramites").remove([storage_path])
    } catch (cleanupError) {
      console.error("Error al limpiar archivo después de fallo:", cleanupError)
    }
    throw AppError.internal(`Error al registrar documento: ${docError?.message || "Error desconocido"}`)
  }

  // Generar URL firmada válida por 10 minutos
  const signedUrl = await createSignedUrl(storage_path, 10)

  // Crear evento
  await adminClient.from("eventos").insert({
    solicitud_id: solicitudId,
    tipo: "documento_subido",
    descripcion: `Documento ${tipo} subido: ${filename}`,
    usuario_id: user.id,
    metadata: {
      documento_id: documento.id,
      tipo_documento: tipo,
      nombre_archivo: filename,
      tamanio_bytes: file.size,
    },
  })

  return {
    id: documento.id,
    signedUrl,
  }
}

/**
 * Obtiene una URL firmada temporal para un documento existente
 */
export async function obtenerSignedUrl(documentoId: string, minutes: number = 10): Promise<string> {
  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const staff = await isStaff()

  const adminClient = await createSupabaseAdminClient()
  const { data: documento, error } = await adminClient
    .from("documentos")
    .select("ruta_storage, solicitud_id, solicitudes!inner(persona_id, personas!inner(user_id))")
    .eq("id", documentoId)
    .single()

  if (error || !documento) {
    throwNotFound("Documento", documentoId)
  }

  // Verificar permisos: staff o dueño
  if (!staff) {
    if (documento.solicitudes?.personas?.user_id !== user.id) {
      throwForbidden("No autorizado para acceder a este documento")
    }
  }

  return createSignedUrl(documento.ruta_storage, minutes)
}

/**
 * Elimina un documento (solo owner en borrador o staff)
 */
export async function eliminarDocumento(documentoId: string): Promise<void> {
  const user = await getCurrentUser()
  if (!user) {
    throwUnauthorized()
  }

  const staff = await isStaff()
  const adminClient = await createSupabaseAdminClient()

  // Obtener documento y verificar permisos
  const { data: documento, error } = await adminClient
    .from("documentos")
    .select("ruta_storage, solicitud_id, solicitudes!inner(estado, persona_id, personas!inner(user_id))")
    .eq("id", documentoId)
    .single()

  if (error || !documento) {
    throwNotFound("Documento", documentoId)
  }

  // Verificar permisos
  if (!staff) {
    if (documento.solicitudes?.personas?.user_id !== user.id) {
      throwForbidden("No autorizado para eliminar este documento")
    }
    const estadoActual = documento.solicitudes?.estado as EstadoTramite
    if (estadoActual !== "borrador") {
      throw AppError.invalidState(
        "Solo se pueden eliminar documentos de solicitudes en borrador",
        { estadoActual, estadoRequerido: "borrador" },
      )
    }
  }

  // Eliminar archivo de Storage
  const { error: storageError } = await adminClient.storage.from("tramites").remove([documento.ruta_storage])

  if (storageError) {
    console.error("Error eliminando archivo de Storage:", storageError)
    // Continuar aunque falle la eliminación del archivo
  }

  // Eliminar registro de la base de datos
  const { error: deleteError } = await adminClient.from("documentos").delete().eq("id", documentoId)

  if (deleteError) {
    throw AppError.internal(`Error al eliminar documento: ${deleteError.message}`)
  }

  // Crear evento
  await adminClient.from("eventos").insert({
    solicitud_id: documento.solicitud_id,
    tipo: "documento_eliminado",
    descripcion: `Documento eliminado: ${documento.ruta_storage}`,
    usuario_id: user.id,
  })
}
