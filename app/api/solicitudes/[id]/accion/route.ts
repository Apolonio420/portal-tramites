import { NextRequest, NextResponse } from "next/server"
import {
  enviarSolicitud,
  observarSolicitud,
  aprobarSolicitud,
  rechazarSolicitud,
} from "@/src/lib/services/solicitudes-service"
import { getCurrentUser } from "@/src/lib/supabase-server"
import { toHttpResponse, AppError } from "@/src/lib/err"
import { randomUUID } from "crypto"

// ============================================================================
// TIPOS DE RESPUESTA Y REQUEST
// ============================================================================

interface AccionRequest {
  tipo: "enviar" | "observar" | "aprobar" | "rechazar"
  motivo?: string
  faltantes?: string[]
}

interface SuccessResponse {
  success: true
  message?: string
  requestId?: string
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
// ENDPOINT POST /api/solicitudes/[id]/accion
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
      logRequest(requestId, "POST", `/api/solicitudes/[id]/accion`, 401, "No autenticado")
      return NextResponse.json<ErrorResponse>(
        { error: "No autenticado", requestId },
        { status: 401 },
      )
    }

    // Obtener ID de parámetros
    const resolvedParams = await params
    const solicitudId = resolvedParams.id

    if (!solicitudId) {
      logRequest(requestId, "POST", `/api/solicitudes/[id]/accion`, 400, "ID de solicitud requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "ID de solicitud requerido", requestId },
        { status: 400 },
      )
    }

    // Parsear y validar body
    const body = await request.json() as AccionRequest
    const { tipo, motivo, faltantes } = body

    if (!tipo) {
      logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 400, "Tipo de acción requerido")
      return NextResponse.json<ErrorResponse>(
        { error: "Tipo de acción requerido", requestId },
        { status: 400 },
      )
    }

    // Validar tipo de acción
    const accionesValidas: AccionRequest["tipo"][] = ["enviar", "observar", "aprobar", "rechazar"]
    if (!accionesValidas.includes(tipo)) {
      logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 400, `Tipo de acción no válido: ${tipo}`)
      return NextResponse.json<ErrorResponse>(
        { error: `Tipo de acción no válido: ${tipo}. Válidos: ${accionesValidas.join(", ")}`, requestId },
        { status: 400 },
      )
    }

    // Ejecutar acción según tipo
    switch (tipo) {
      case "enviar":
        await enviarSolicitud(solicitudId)
        logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 200, undefined)
        return NextResponse.json<SuccessResponse>(
          { success: true, message: "Solicitud enviada correctamente", requestId },
          { status: 200 },
        )

      case "observar":
        if (!motivo) {
          logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 400, "Motivo requerido para observar")
          return NextResponse.json<ErrorResponse>(
            { error: "Motivo requerido para observar solicitud", requestId },
            { status: 400 },
          )
        }
        await observarSolicitud(solicitudId, motivo, faltantes || [])
        logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 200, undefined)
        return NextResponse.json<SuccessResponse>(
          { success: true, message: "Solicitud observada correctamente", requestId },
          { status: 200 },
        )

      case "aprobar":
        await aprobarSolicitud(solicitudId)
        logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 200, undefined)
        return NextResponse.json<SuccessResponse>(
          { success: true, message: "Solicitud aprobada correctamente", requestId },
          { status: 200 },
        )

      case "rechazar":
        if (!motivo) {
          logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 400, "Motivo requerido para rechazar")
          return NextResponse.json<ErrorResponse>(
            { error: "Motivo requerido para rechazar solicitud", requestId },
            { status: 400 },
          )
        }
        await rechazarSolicitud(solicitudId, motivo)
        logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 200, undefined)
        return NextResponse.json<SuccessResponse>(
          { success: true, message: "Solicitud rechazada correctamente", requestId },
          { status: 200 },
        )

      default:
        logRequest(requestId, "POST", `/api/solicitudes/${solicitudId}/accion`, 400, `Acción no implementada: ${tipo}`)
        return NextResponse.json<ErrorResponse>(
          { error: `Acción no implementada: ${tipo}`, requestId },
          { status: 400 },
        )
    }
  } catch (error: unknown) {
    console.error(`[${requestId}] Error en POST /api/solicitudes/:id/accion:`, error)

    const httpResponse = toHttpResponse(error)
    logRequest(requestId, "POST", `/api/solicitudes/[id]/accion`, httpResponse.status, httpResponse.error)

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
