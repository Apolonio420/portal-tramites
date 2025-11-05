import { NextRequest, NextResponse } from "next/server"
import { crearSolicitud, type CrearSolicitudInput } from "@/src/lib/services/solicitudes-service"
import { getCurrentUser } from "@/src/lib/supabase-server"
import { isCategoriaValida, type TramiteCategoria } from "@/src/config/tramites"
import { toHttpResponse, AppError } from "@/src/lib/err"
import { randomUUID } from "crypto"

// ============================================================================
// TIPOS DE RESPUESTA
// ============================================================================

interface CrearSolicitudResponse {
  id: string
  numero_expediente: string | null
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
// ENDPOINT POST /api/solicitudes
// ============================================================================

export async function POST(request: NextRequest) {
  const requestId = randomUUID()
  
  try {
    // Verificar autenticación
    const user = await getCurrentUser()
    if (!user) {
      logRequest(requestId, "POST", "/api/solicitudes", 401, "No autenticado")
      return NextResponse.json<ErrorResponse>(
        { error: "No autenticado", requestId },
        { status: 401 },
      )
    }

    // Parsear y validar body
    const body = await request.json()
    const { categoria, personaInput, datos_adicionales } = body

    // Validar categoría
    if (!categoria) {
      logRequest(requestId, "POST", "/api/solicitudes", 400, "Categoría requerida")
      return NextResponse.json<ErrorResponse>(
        { error: "Categoría requerida", requestId },
        { status: 400 },
      )
    }

    if (!isCategoriaValida(categoria)) {
      logRequest(requestId, "POST", "/api/solicitudes", 400, `Categoría no válida: ${categoria}`)
      return NextResponse.json<ErrorResponse>(
        { error: `Categoría no válida: ${categoria}`, requestId },
        { status: 400 },
      )
    }

    // Validar personaInput
    if (!personaInput) {
      logRequest(requestId, "POST", "/api/solicitudes", 400, "Datos de persona requeridos")
      return NextResponse.json<ErrorResponse>(
        { error: "Datos de persona requeridos", requestId },
        { status: 400 },
      )
    }

    if (!personaInput.dni || !personaInput.nombre) {
      logRequest(requestId, "POST", "/api/solicitudes", 400, "DNI y nombre son requeridos")
      return NextResponse.json<ErrorResponse>(
        { error: "DNI y nombre son requeridos", requestId },
        { status: 400 },
      )
    }

    // Crear solicitud usando el servicio
    const input: CrearSolicitudInput = {
      categoria: categoria as TramiteCategoria,
      personaInput: {
        dni: personaInput.dni,
        nombre: personaInput.nombre,
        apellido: personaInput.apellido,
        telefono: personaInput.telefono,
        email: personaInput.email,
      },
      datos_adicionales: datos_adicionales || {},
    }

    const resultado = await crearSolicitud(input)
    logRequest(requestId, "POST", "/api/solicitudes", 201)

    return NextResponse.json<CrearSolicitudResponse>(resultado, { status: 201 })
  } catch (error: unknown) {
    console.error(`[${requestId}] Error en POST /api/solicitudes:`, error)

    const httpResponse = toHttpResponse(error)
    logRequest(requestId, "POST", "/api/solicitudes", httpResponse.status, httpResponse.error)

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
