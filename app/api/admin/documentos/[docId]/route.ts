import { NextRequest, NextResponse } from "next/server"
import { createSupabaseAdminClient, getCurrentUser, isStaff } from "@/src/lib/supabase-server"
import { createSignedUrl } from "@/src/lib/services/documentos-service"
import { toHttpResponse } from "@/src/lib/err"
import { randomUUID } from "crypto"

// ============================================================================
// TIPOS DE RESPUESTA
// ============================================================================

interface SignedUrlResponse {
  signedUrl: string
  expiresIn: number // segundos
  documentoId: string
}

interface ErrorResponse {
  error: string
  requestId?: string
}

// ============================================================================
// HELPER DE LOGGING
// ============================================================================

function logRequest(requestId: string, method: string, path: string, status: number, error?: string) {
  const timestamp = new Date().toISOString()
  if (error) {
    console.error(`[${timestamp}] [${requestId}] ${method} ${path} → ${status} | Error: ${error}`)
  } else {
    console.log(`[${timestamp}] [${requestId}] ${method} ${path} → ${status}`)
  }
}

// ============================================================================
// ENDPOINT GET /api/admin/documentos/:docId
// ============================================================================

/**
 * Endpoint para obtener signed URL de un documento (solo staff)
 * 
 * Genera una signed URL corta (2 minutos) para que el staff pueda
 * revisar/previsualizar documentos rápidamente.
 * 
 * Requisitos:
 * - Usuario autenticado
 * - Rol de staff (validado con isStaff())
 * 
 * Uso:
 *   GET /api/admin/documentos/{documentoId}
 *   Authorization: Bearer {token}
 * 
 * Respuesta:
 *   {
 *     "signedUrl": "https://...",
 *     "expiresIn": 120,
 *     "documentoId": "uuid"
 *   }
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ docId: string }> },
) {
  const requestId = randomUUID()

  try {
    // Verificar autenticación
    const user = await getCurrentUser()
    if (!user) {
      logRequest(requestId, "GET", `/api/admin/documentos/[docId]`, 401, "No autenticado")
      return NextResponse.json<ErrorResponse>(
        { error: "No autenticado", requestId },
        { status: 401 },
      )
    }

    // Verificar que es staff
    const staff = await isStaff()
    if (!staff) {
      logRequest(requestId, "GET", `/api/admin/documentos/[docId]`, 403, "No autorizado - Solo staff")
      return NextResponse.json<ErrorResponse>(
        { error: "No autorizado. Solo el staff puede acceder a este endpoint.", requestId },
        { status: 403 },
      )
    }

    // Obtener ID del documento desde parámetros
    const resolvedParams = await params
    const documentoId = resolvedParams.docId

    if (!documentoId) {
      logRequest(requestId, "GET", `/api/admin/documentos/[docId]`, 400, "ID de documento requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "ID de documento requerido", requestId },
        { status: 400 },
      )
    }

    // Obtener la ruta del documento desde la base de datos
    const adminClient = await createSupabaseAdminClient()
    const { data: documento, error: docError } = await adminClient
      .from("documentos")
      .select("ruta_storage, id")
      .eq("id", documentoId)
      .single()

    if (docError || !documento) {
      logRequest(requestId, "GET", `/api/admin/documentos/${documentoId}`, 404, "Documento no encontrado")
      return NextResponse.json<ErrorResponse>(
        { error: "Documento no encontrado", requestId },
        { status: 404 },
      )
    }

    // Generar signed URL corta (2 minutos) para staff
    // Usar directamente createSignedUrl ya que ya validamos que es staff
    const signedUrl = await createSignedUrl(documento.ruta_storage, 2) // 2 minutos

    logRequest(requestId, "GET", `/api/admin/documentos/${documentoId}`, 200)

    return NextResponse.json<SignedUrlResponse>(
      {
        signedUrl,
        expiresIn: 120, // 2 minutos en segundos
        documentoId: documento.id,
      },
      { status: 200 },
    )
  } catch (error: unknown) {
    console.error(`[${requestId}] Error en GET /api/admin/documentos/:docId:`, error)

    const httpResponse = toHttpResponse(error)
    logRequest(requestId, "GET", `/api/admin/documentos/[docId]`, httpResponse.status, httpResponse.error)

    return NextResponse.json<ErrorResponse>(
      {
        error: httpResponse.error,
        requestId,
        ...(httpResponse.code && { code: httpResponse.code }),
        ...(httpResponse.details && { details: httpResponse.details }),
      },
      { status: httpResponse.status },
    )
  }
}

