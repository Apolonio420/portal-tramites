import { NextRequest, NextResponse } from "next/server"
import { obtenerSolicitud, type DetalleSolicitud } from "@/src/lib/services/solicitudes-service"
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
// ENDPOINT GET /api/solicitudes/[id]
// ============================================================================

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = randomUUID()
  
  try {
    // Verificar autenticación
    const user = await getCurrentUser()
    if (!user) {
      logRequest(requestId, "GET", `/api/solicitudes/[id]`, 401, "No autenticado")
      return NextResponse.json<ErrorResponse>(
        { error: "No autenticado", requestId },
        { status: 401 },
      )
    }

    // Obtener ID de parámetros
    const resolvedParams = await params
    const id = resolvedParams.id

    if (!id) {
      logRequest(requestId, "GET", `/api/solicitudes/[id]`, 400, "ID de solicitud requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "ID de solicitud requerido", requestId },
        { status: 400 },
      )
    }

    // Obtener solicitud usando el servicio (ya verifica permisos)
    const solicitud = await obtenerSolicitud(id)
    logRequest(requestId, "GET", `/api/solicitudes/${id}`, 200)

    return NextResponse.json<DetalleSolicitud>(solicitud, { status: 200 })
  } catch (error: unknown) {
    console.error(`[${requestId}] Error en GET /api/solicitudes/:id:`, error)

    const httpResponse = toHttpResponse(error)
    logRequest(requestId, "GET", `/api/solicitudes/[id]`, httpResponse.status, httpResponse.error)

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
