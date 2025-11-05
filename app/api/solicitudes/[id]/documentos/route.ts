import { NextRequest, NextResponse } from "next/server"
import { subirDocumento } from "@/src/lib/services/documentos-service"
import { getCurrentUser } from "@/src/lib/supabase-server"
import { toHttpResponse } from "@/src/lib/err"
import { randomUUID } from "crypto"

// ============================================================================
// TIPOS DE RESPUESTA
// ============================================================================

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
// ENDPOINT POST /api/solicitudes/[id]/documentos
// ============================================================================

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID()
  
  try {
    // Verificar autenticación
    const user = await getCurrentUser()
    if (!user) {
      logRequest(requestId, "POST", `/api/solicitudes/[id]/documentos`, 401, "No autenticado")
      return NextResponse.json<ErrorResponse>(
        { error: "No autenticado", requestId },
        { status: 401 },
      )
    }

    // Obtener ID de parámetros
    const resolvedParams = await params
    const solicitudId = resolvedParams.id

    if (!solicitudId) {
      logRequest(requestId, "POST", `/api/solicitudes/[id]/documentos`, 400, "ID de solicitud requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "ID de solicitud requerido", requestId },
        { status: 400 },
      )
    }

    // Parsear FormData (multipart/form-data)
    const formData = await request.formData()
    const file = formData.get("file") as File | null
    const tipo = formData.get("tipo") as string | null

    // Validar campos requeridos
    if (!file) {
      logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/documentos`, 400, "Archivo requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "Archivo requerido", requestId },
        { status: 400 },
      )
    }

    if (!tipo) {
      logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/documentos`, 400, "Tipo de documento requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "Tipo de documento requerido", requestId },
        { status: 400 },
      )
    }

    // Validar que sea un archivo válido
    if (!(file instanceof File)) {
      logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/documentos`, 400, "Archivo inválido")
      return NextResponse.json<ErrorResponse>(
        { error: "Archivo inválido", requestId },
        { status: 400 },
      )
    }

    // Validar tamaño mínimo (mayor a 0)
    if (file.size === 0) {
      logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/documentos`, 400, "El archivo está vacío")
      return NextResponse.json<ErrorResponse>(
        { error: "El archivo está vacío", requestId },
        { status: 400 },
      )
    }

    // Subir documento usando el servicio
    const documento = await subirDocumento({
      solicitudId,
      file,
      tipo,
    })

    logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/documentos`, 201)
    return NextResponse.json(documento, { status: 201 })
  } catch (error: unknown) {
    console.error(`[${requestId}] Error en POST /api/solicitudes/:id/documentos:`, error)

    const httpResponse = toHttpResponse(error)
    logRequest(requestId, "POST", `/api/solicitudes/[id]/documentos`, httpResponse.status, httpResponse.error)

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
