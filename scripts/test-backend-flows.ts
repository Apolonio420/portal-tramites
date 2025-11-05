#!/usr/bin/env tsx
/**
 * Script de prueba para todos los flujos del backend de trámites
 * 
 * IMPORTANTE: Este script requiere que el servidor esté corriendo y que haya una sesión activa.
 * 
 * Para usar este script:
 * 1. Asegúrate de estar autenticado en el navegador (http://localhost:3001)
 * 2. Ejecuta este script desde la terminal
 * 
 * O mejor aún, usa el script smoke.ts que prueba directamente contra la base de datos:
 * npm run smoke
 * 
 * Prueba:
 * 1. Crear solicitud
 * 2. Obtener solicitud
 * 3. Subir documentos
 * 4. Enviar solicitud
 * 5. Observar solicitud
 * 6. Aprobar solicitud
 * 7. Rechazar solicitud
 * 8. Obtener mis trámites
 */

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3001"
const API_BASE = `${BASE_URL}/api`

// Colores para la terminal
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
}

function log(message: string, color: keyof typeof colors = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function logStep(step: number, message: string) {
  log(`\n[${step}] ${message}`, "cyan")
}

function logSuccess(message: string) {
  log(`✅ ${message}`, "green")
}

function logError(message: string) {
  log(`❌ ${message}`, "red")
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, "yellow")
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, "blue")
}

// Tipos
interface TestResult {
  success: boolean
  message: string
  data?: any
  error?: any
}

interface Solicitud {
  id: string
  numero_expediente: string | null
}

interface Documento {
  id: string
  codigo_documento: string
  nombre_archivo: string
}

// ============================================================================
// HELPERS DE PRUEBA
// ============================================================================

async function testEndpoint(
  method: string,
  url: string,
  options: RequestInit = {},
): Promise<TestResult> {
  try {
    const response = await fetch(url, {
      method,
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      return {
        success: false,
        message: `HTTP ${response.status}: ${data.error || response.statusText}`,
        error: data,
      }
    }

    return {
      success: true,
      message: `HTTP ${response.status}`,
      data,
    }
  } catch (error: any) {
    return {
      success: false,
      message: `Error de red: ${error.message}`,
      error,
    }
  }
}

// Crear un archivo de prueba simple
function createTestFile(filename: string, content: string = "test content"): File {
  const blob = new Blob([content], { type: "application/pdf" })
  return new File([blob], filename, { type: "application/pdf" })
}

// ============================================================================
// PRUEBAS
// ============================================================================

async function testCrearSolicitud(): Promise<TestResult & { solicitudId?: string }> {
  logStep(1, "Crear Solicitud - POST /api/solicitudes")

  const testData = {
    categoria: "DIABETES",
    personaInput: {
      dni: "12345678",
      nombre: "Juan",
      apellido: "Pérez",
      telefono: "1122334455",
      email: "juan.perez@test.com",
    },
    datos_adicionales: {
      provincia: "Buenos Aires",
      delegacion: "La Plata",
    },
  }

  logInfo(`Enviando: ${JSON.stringify(testData, null, 2)}`)

  const result = await testEndpoint("POST", `${API_BASE}/solicitudes`, {
    body: JSON.stringify(testData),
  })

  if (result.success && result.data?.id) {
    logSuccess(`Solicitud creada: ${result.data.id}`)
    logInfo(`Número de expediente: ${result.data.numero_expediente || "N/A"}`)
    return { ...result, solicitudId: result.data.id }
  } else {
    logError(result.message)
    if (result.error) {
      logInfo(`Detalles: ${JSON.stringify(result.error, null, 2)}`)
    }
    return result
  }
}

async function testObtenerSolicitud(solicitudId: string): Promise<TestResult> {
  logStep(2, `Obtener Solicitud - GET /api/solicitudes/${solicitudId}`)

  const result = await testEndpoint("GET", `${API_BASE}/solicitudes/${solicitudId}`)

  if (result.success) {
    logSuccess(`Solicitud obtenida correctamente`)
    logInfo(`Estado: ${result.data?.estado || "N/A"}`)
    logInfo(`Categoría: ${result.data?.categoria || "N/A"}`)
    logInfo(`Documentos: ${result.data?.documentos?.length || 0}`)
  } else {
    logError(result.message)
    if (result.error) {
      logInfo(`Detalles: ${JSON.stringify(result.error, null, 2)}`)
    }
  }

  return result
}

async function testSubirDocumento(
  solicitudId: string,
  tipo: string,
  filename: string,
): Promise<TestResult & { documentoId?: string }> {
  logStep(3, `Subir Documento - POST /api/solicitudes/${solicitudId}/documentos`)

  const file = createTestFile(filename, `Test content for ${tipo}`)
  const formData = new FormData()
  formData.append("file", file)
  formData.append("tipo", tipo)

  logInfo(`Subiendo: ${filename} (tipo: ${tipo})`)

  try {
    const response = await fetch(`${API_BASE}/solicitudes/${solicitudId}/documentos`, {
      method: "POST",
      body: formData,
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      logError(`HTTP ${response.status}: ${data.error || response.statusText}`)
      return {
        success: false,
        message: `HTTP ${response.status}: ${data.error || response.statusText}`,
        error: data,
      }
    }

    logSuccess(`Documento subido: ${data.id}`)
    logInfo(`Código: ${data.codigo_documento || "N/A"}`)
    logInfo(`Archivo: ${data.nombre_archivo || "N/A"}`)

    return {
      success: true,
      message: `HTTP ${response.status}`,
      data,
      documentoId: data.id,
    }
  } catch (error: any) {
    logError(`Error de red: ${error.message}`)
    return {
      success: false,
      message: `Error de red: ${error.message}`,
      error,
    }
  }
}

async function testAccionSolicitud(
  solicitudId: string,
  tipo: "enviar" | "observar" | "aprobar" | "rechazar",
  motivo?: string,
  faltantes?: string[],
): Promise<TestResult> {
  logStep(4, `Acción ${tipo.toUpperCase()} - POST /api/solicitudes/${solicitudId}/accion`)

  const body: any = { tipo }
  if (motivo) body.motivo = motivo
  if (faltantes) body.faltantes = faltantes

  logInfo(`Enviando: ${JSON.stringify(body, null, 2)}`)

  const result = await testEndpoint("POST", `${API_BASE}/solicitudes/${solicitudId}/accion`, {
    body: JSON.stringify(body),
  })

  if (result.success) {
    logSuccess(`Acción ${tipo} ejecutada correctamente`)
    if (result.data?.message) {
      logInfo(result.data.message)
    }
  } else {
    logError(result.message)
    if (result.error) {
      logInfo(`Detalles: ${JSON.stringify(result.error, null, 2)}`)
    }
  }

  return result
}

async function testObtenerMisTramites(): Promise<TestResult> {
  logStep(5, "Obtener Mis Trámites - GET /api/mis-tramites")

  const result = await testEndpoint("GET", `${API_BASE}/mis-tramites`)

  if (result.success) {
    const solicitudes = result.data?.solicitudes || []
    logSuccess(`Trámites obtenidos: ${solicitudes.length}`)
    if (solicitudes.length > 0) {
      solicitudes.forEach((s: any, i: number) => {
        logInfo(
          `  ${i + 1}. ${s.numero_expediente || s.id} - ${s.categoria} - ${s.estado}`,
        )
      })
    }
  } else {
    logError(result.message)
    if (result.error) {
      logInfo(`Detalles: ${JSON.stringify(result.error, null, 2)}`)
    }
  }

  return result
}

// ============================================================================
// FLUJO COMPLETO
// ============================================================================

async function runFullFlow() {
  log("\n" + "=".repeat(60), "blue")
  log("🧪 PRUEBAS DE FLUJOS DEL BACKEND - PORTAL DE TRÁMITES", "blue")
  log("=".repeat(60) + "\n", "blue")

  logInfo(`URL Base: ${BASE_URL}`)
  logInfo(`API Base: ${API_BASE}\n`)

  let solicitudId: string | null = null
  const results: TestResult[] = []

  try {
    // 1. Crear solicitud
    const crearResult = await testCrearSolicitud()
    results.push(crearResult)

    if (!crearResult.success || !crearResult.solicitudId) {
      logError("\n❌ No se pudo crear la solicitud. Abortando pruebas.")
      logWarning("⚠️  Asegúrate de estar autenticado y que la base de datos esté configurada.")
      return
    }

    solicitudId = crearResult.solicitudId

    // 2. Obtener solicitud
    const obtenerResult = await testObtenerSolicitud(solicitudId)
    results.push(obtenerResult)

    // 3. Subir documentos
    const documentos = [
      { tipo: "dni", filename: "dni.pdf" },
      { tipo: "pedido_medico", filename: "pedido-medico.pdf" },
      { tipo: "anexo_ii", filename: "anexo-ii.pdf" },
    ]

    for (const doc of documentos) {
      const docResult = await testSubirDocumento(solicitudId, doc.tipo, doc.filename)
      results.push(docResult)
    }

    // 4. Enviar solicitud
    const enviarResult = await testAccionSolicitud(solicitudId, "enviar")
    results.push(enviarResult)

    // 5. Observar solicitud (solo si se envió correctamente)
    if (enviarResult.success) {
      const observarResult = await testAccionSolicitud(
        solicitudId,
        "observar",
        "Falta información adicional",
        ["resumen_hc"],
      )
      results.push(observarResult)
    }

    // 6. Aprobar solicitud (solo si se observó correctamente)
    // Nota: En un flujo real, primero habría que resolver la observación
    // const aprobarResult = await testAccionSolicitud(solicitudId, "aprobar")
    // results.push(aprobarResult)

    // 7. Obtener mis trámites
    const misTramitesResult = await testObtenerMisTramites()
    results.push(misTramitesResult)
  } catch (error: any) {
    logError(`\n❌ Error inesperado: ${error.message}`)
    console.error(error)
  }

  // Resumen final
  log("\n" + "=".repeat(60), "blue")
  log("📊 RESUMEN DE PRUEBAS", "blue")
  log("=".repeat(60), "blue")

  const exitosas = results.filter((r) => r.success).length
  const fallidas = results.filter((r) => !r.success).length

  log(`\n✅ Exitosas: ${exitosas}`, "green")
  log(`❌ Fallidas: ${fallidas}`, fallidas > 0 ? "red" : "green")
  log(`📊 Total: ${results.length}\n`)

  if (fallidas > 0) {
    log("\n⚠️  PRUEBAS FALLIDAS:", "yellow")
    results.forEach((result, i) => {
      if (!result.success) {
        log(`  ${i + 1}. ${result.message}`, "red")
      }
    })
  }

  if (solicitudId) {
    log(`\n🔗 ID de solicitud de prueba: ${solicitudId}`, "cyan")
    log(`   Puedes verificar en: ${BASE_URL}/mis-tramites\n`, "gray")
  }

  process.exit(fallidas > 0 ? 1 : 0)
}

// ============================================================================
// FUNCIÓN PRINCIPAL CON INSTRUCCIONES
// ============================================================================

async function main() {
  log("\n" + "=".repeat(60), "blue")
  log("🧪 PRUEBAS DE FLUJOS DEL BACKEND - PORTAL DE TRÁMITES", "blue")
  log("=".repeat(60), "blue")

  logWarning("\n⚠️  IMPORTANTE:")
  logInfo("Este script prueba los endpoints HTTP de la API.")
  logInfo("Para pruebas completas contra la base de datos, usa: npm run smoke\n")

  logInfo("📋 INSTRUCCIONES:")
  logInfo("1. Asegúrate de que el servidor esté corriendo (npm run dev)")
  logInfo("2. Abre http://localhost:3001 en tu navegador")
  logInfo("3. Autentícate con tu DNI")
  logInfo("4. Copia las cookies de sesión de tu navegador\n")

  logWarning("⚠️  Nota: Este script puede fallar si no hay sesión activa.")
  logWarning("Para pruebas más completas, usa el script smoke.ts que prueba directamente la BD.\n")

  logInfo("Presiona Ctrl+C para cancelar o espera 5 segundos para continuar...\n")

  // Esperar 5 segundos para dar tiempo a cancelar
  await new Promise((resolve) => setTimeout(resolve, 5000))

  await runFullFlow()
}

// Ejecutar
main().catch((error) => {
  logError(`\n❌ Error fatal: ${error.message}`)
  console.error(error)
  process.exit(1)
})

