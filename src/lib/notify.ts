"use server"

import { getServerEnv } from "@/src/env"

/**
 * Tipo de notificación permitido
 */
export type TipoNotificacion = "recibido" | "observado" | "aprobado" | "rechazado"

/**
 * Notifica a una persona sobre el estado de su solicitud
 * 
 * Si RESEND_API_KEY está configurado, envía email usando Resend.
 * Si no, solo registra en consola.
 * 
 * Esta función NO bloquea si falla (try/catch silencioso).
 * 
 * @param solicitudId ID de la solicitud
 * @param tipo Tipo de notificación
 */
export async function notifyPersona(solicitudId: string, tipo: TipoNotificacion): Promise<void> {
  try {
    // Verificar si RESEND_API_KEY está configurado
    const serverEnv = getServerEnv()
    const resendApiKey = serverEnv.RESEND_API_KEY

    if (resendApiKey) {
      // Intentar enviar email usando Resend
      await enviarEmailResend(resendApiKey, solicitudId, tipo)
    } else {
      // Registrar en consola si no está configurado
      console.info("[NOTIFY]", { solicitudId, tipo })
    }
  } catch (error: unknown) {
    // No lanzar error para no interrumpir el flujo principal
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    console.error("[NOTIFY] Error al notificar:", errorMessage)
    // Registrar en consola como fallback
    console.info("[NOTIFY]", { solicitudId, tipo })
  }
}

/**
 * Envía email usando Resend API
 * 
 * @param apiKey API Key de Resend
 * @param solicitudId ID de la solicitud
 * @param tipo Tipo de notificación
 */
async function enviarEmailResend(
  apiKey: string,
  solicitudId: string,
  tipo: TipoNotificacion,
): Promise<void> {
  try {
    // Intentar importar Resend dinámicamente
    let Resend: any
    try {
      const resendModule = await import("resend")
      Resend = resendModule.Resend
    } catch (importError: unknown) {
      const errorMessage = importError instanceof Error ? importError.message : "Error desconocido"
      if (
        errorMessage.includes("Cannot find module") ||
        errorMessage.includes("MODULE_NOT_FOUND") ||
        errorMessage.includes("resend")
      ) {
        console.warn("[NOTIFY] Resend no está instalado. Ejecute: pnpm add resend")
        console.info("[NOTIFY]", { solicitudId, tipo })
        return
      }
      throw importError
    }

    // Obtener datos de la solicitud para el email
    const { obtenerSolicitud } = await import("@/src/lib/services/solicitudes-service")
    const { getTramiteConfig } = await import("@/src/config/tramites")
    const solicitud = await obtenerSolicitud(solicitudId)

    if (!solicitud.personas?.email) {
      console.info(`[NOTIFY] No se puede notificar: persona sin email. Solicitud: ${solicitudId}`)
      return
    }

    const config = getTramiteConfig(solicitud.categoria as any)
    const nombre = `${solicitud.personas.nombre}${solicitud.personas.apellido ? ` ${solicitud.personas.apellido}` : ""}`

    // Obtener email remitente desde env
    const serverEnv = getServerEnv()
    const resendFromEmail = serverEnv.RESEND_FROM_EMAIL || "noreply@osprera.org.ar"

    // Generar asunto y mensaje según tipo
    const asunto = generarAsunto(tipo, solicitud.numero_expediente)
    const mensaje = generarMensaje(tipo, config.titulo, solicitud.observaciones)

    const resend = new Resend(apiKey)

    const { data, error } = await resend.emails.send({
      from: `OSPRERA <${resendFromEmail}>`,
      to: solicitud.personas.email,
      subject: asunto,
      html: generarPlantillaHTML(nombre, mensaje, solicitud.numero_expediente, config.titulo, tipo, solicitud.observaciones),
      text: generarPlantillaTexto(nombre, mensaje, solicitud.numero_expediente, config.titulo, tipo, solicitud.observaciones),
    })

    if (error) {
      throw new Error(`Error al enviar email: ${error.message}`)
    }

    console.info(`[NOTIFY] Email enviado exitosamente. ID: ${data?.id}`)
  } catch (error: unknown) {
    // Si el error es porque resend no está instalado, registrar y continuar
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    if (errorMessage.includes("Cannot find module") || errorMessage.includes("resend")) {
      console.warn("[NOTIFY] Resend no está instalado. Ejecute: pnpm add resend")
      console.info("[NOTIFY]", { solicitudId, tipo })
      return
    }
    // Relanzar error para que sea capturado por el try/catch externo
    throw error
  }
}

/**
 * Genera el asunto del email según el tipo de notificación
 */
function generarAsunto(tipo: TipoNotificacion, numeroExpediente: string | null): string {
  const expediente = numeroExpediente ? ` ${numeroExpediente}` : ""
  switch (tipo) {
    case "recibido":
      return `OSPRERA - Trámite recibido${expediente}`
    case "observado":
      return `OSPRERA - Trámite observado${expediente}`
    case "aprobado":
      return `OSPRERA - Trámite aprobado${expediente}`
    case "rechazado":
      return `OSPRERA - Trámite rechazado${expediente}`
  }
}

/**
 * Genera el mensaje según el tipo de notificación
 */
function generarMensaje(tipo: TipoNotificacion, tituloCategoria: string, observaciones?: string | null): string {
  switch (tipo) {
    case "recibido":
      return `Su trámite de ${tituloCategoria} ha sido recibido y está en proceso de revisión. Le notificaremos cualquier actualización.`
    case "observado":
      return `Su trámite de ${tituloCategoria} requiere atención. Por favor, revise las observaciones indicadas y complete la información faltante.`
    case "aprobado":
      return `¡Excelente noticia! Su trámite de ${tituloCategoria} ha sido aprobado.`
    case "rechazado":
      return `Su trámite de ${tituloCategoria} ha sido rechazado. Por favor, revise el motivo indicado.`
  }
}

/**
 * Genera plantilla HTML simple para el email
 */
function generarPlantillaHTML(
  nombre: string,
  mensaje: string,
  numeroExpediente: string | null,
  tituloCategoria: string,
  tipo: TipoNotificacion,
  observaciones?: string | null,
): string {
  const colorEstado = {
    recibido: "#00613c",
    observado: "#ffd100",
    aprobado: "#00613c",
    rechazado: "#dc2626",
  }[tipo]

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${generarAsunto(tipo, numeroExpediente)}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: ${colorEstado}; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
    <h1 style="color: white; margin: 0;">OSPRERA</h1>
  </div>
  
  <div style="background-color: #f9fafb; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
    <h2 style="color: #00613c; margin-top: 0;">Estimado/a ${nombre},</h2>
    
    <p>${mensaje}</p>
    
    <div style="background-color: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${colorEstado};">
      <p style="margin: 0;"><strong>Número de Expediente:</strong> ${numeroExpediente || "Sin número asignado"}</p>
      <p style="margin: 10px 0 0 0;"><strong>Categoría:</strong> ${tituloCategoria}</p>
      <p style="margin: 10px 0 0 0;"><strong>Estado:</strong> <span style="color: ${colorEstado}; font-weight: bold;">${tipo.toUpperCase()}</span></p>
    </div>
    
    ${observaciones && (tipo === "observado" || tipo === "rechazado") ? `
    <div style="background-color: ${tipo === "observado" ? "#fef3c7" : "#fee2e2"}; padding: 15px; border-radius: 8px; border-left: 4px solid ${tipo === "observado" ? "#f59e0b" : "#dc2626"}; margin: 20px 0;">
      <h3 style="margin-top: 0; color: ${tipo === "observado" ? "#92400e" : "#991b1b"};">${tipo === "observado" ? "Observaciones:" : "Motivo:"}</h3>
      <p style="margin: 0; color: ${tipo === "observado" ? "#78350f" : "#7f1d1d"};">${observaciones}</p>
    </div>
    ` : ""}
    
    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
      <p style="margin: 0; font-size: 14px; color: #6b7280;">
        Puede consultar el estado de sus trámites ingresando al portal de trámites.
      </p>
      <p style="margin: 10px 0 0 0; font-size: 14px; color: #6b7280;">
        Si tiene dudas, puede contactarnos al (011) 4312-2500 o consultas@osprera.org.ar
      </p>
    </div>
  </div>
  
  <div style="text-align: center; margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 12px;">
    <p style="margin: 0;">© ${new Date().getFullYear()} OSPRERA - Obra Social del Personal Rural y Estibadores de la República Argentina</p>
    <p style="margin: 5px 0 0 0;">Reconquista 630 - (1003) Capital Federal</p>
  </div>
</body>
</html>
  `.trim()
}

/**
 * Genera plantilla de texto plano para el email
 */
function generarPlantillaTexto(
  nombre: string,
  mensaje: string,
  numeroExpediente: string | null,
  tituloCategoria: string,
  tipo: TipoNotificacion,
  observaciones?: string | null,
): string {
  return `
OSPRERA - Portal de Trámites

Estimado/a ${nombre},

${mensaje}

Número de Expediente: ${numeroExpediente || "Sin número asignado"}
Categoría: ${tituloCategoria}
Estado: ${tipo.toUpperCase()}
${observaciones && (tipo === "observado" || tipo === "rechazado") ? `\n${tipo === "observado" ? "Observaciones" : "Motivo"}:\n${observaciones}\n` : ""}

Puede consultar el estado de sus trámites ingresando al portal de trámites.
Si tiene dudas, puede contactarnos al (011) 4312-2500 o consultas@osprera.org.ar

© ${new Date().getFullYear()} OSPRERA - Obra Social del Personal Rural y Estibadores de la República Argentina
Reconquista 630 - (1003) Capital Federal
  `.trim()
}

