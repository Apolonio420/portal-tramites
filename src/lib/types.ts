/**
 * Tipos mapeados a los enums SQL de Supabase
 * 
 * Estos tipos deben coincidir exactamente con los valores definidos en:
 * supabase/migrations/001_tramites_schema.sql
 */

/**
 * Estados de trámite según enum SQL estado_tramite
 */
export type EstadoTramite =
  | "borrador"
  | "pendiente"
  | "observado"
  | "aprobado"
  | "rechazado"
  | "completado"

/**
 * Categorías de trámite según enum SQL categoria_tramite
 * Nota: Los valores en SQL pueden tener espacios, pero en TypeScript usamos guiones bajos
 */
export type CategoriaTramite =
  | "DIABETES"
  | "DISCAPACIDAD"
  | "SALUD_SEXUAL"
  | "PROTESIS"
  | "CRONICOS"
  | "TRATAMIENTOS_ESPECIALES"

/**
 * Tipos de documento según enum SQL tipo_doc
 */
export type TipoDoc =
  | "dni"
  | "pedido_medico"
  | "resumen_hc"
  | "estudios"
  | "anexo_ii"
  | "cud"
  | "presupuesto"
  | "justificacion"
  | "informe_medico_detallado"
  | "otro"

/**
 * Tipos de tarea según enum SQL tipo_tarea
 */
export type TipoTarea =
  | "revision"
  | "validacion"
  | "aprobacion"
  | "observacion"
  | "seguimiento"

/**
 * Estados de documento (no es un enum SQL, pero es un valor común)
 */
export type EstadoDocumento =
  | "pendiente"
  | "aprobado"
  | "rechazado"
  | "obsoleto"

/**
 * Prioridades de solicitud (no es un enum SQL, pero es un valor común)
 */
export type PrioridadSolicitud =
  | "baja"
  | "normal"
  | "alta"
  | "urgente"

// ============================================================================
// HELPERS DE VALIDACIÓN
// ============================================================================

/**
 * Verifica si un string es un EstadoTramite válido
 */
export function isEstadoTramite(value: string): value is EstadoTramite {
  return ["borrador", "pendiente", "observado", "aprobado", "rechazado", "completado"].includes(value)
}

/**
 * Verifica si un string es un CategoriaTramite válido
 */
export function isCategoriaTramite(value: string): value is CategoriaTramite {
  return ["DIABETES", "DISCAPACIDAD", "SALUD_SEXUAL", "PROTESIS", "CRONICOS", "TRATAMIENTOS_ESPECIALES"].includes(value)
}

/**
 * Verifica si un string es un TipoDoc válido
 */
export function isTipoDoc(value: string): value is TipoDoc {
  return [
    "dni",
    "pedido_medico",
    "resumen_hc",
    "estudios",
    "anexo_ii",
    "cud",
    "presupuesto",
    "justificacion",
    "informe_medico_detallado",
    "otro",
  ].includes(value)
}

/**
 * Convierte una categoría de trámite a su formato SQL (con espacios si es necesario)
 * Útil para cuando se necesita comparar con valores de la base de datos
 */
export function categoriaTramiteToSQL(categoria: CategoriaTramite): string {
  const mapping: Record<CategoriaTramite, string> = {
    DIABETES: "DIABETES",
    DISCAPACIDAD: "DISCAPACIDAD",
    SALUD_SEXUAL: "SALUD SEXUAL", // SQL usa espacio, TypeScript usa guión bajo
    PROTESIS: "PROTESIS",
    CRONICOS: "CRONICAS", // SQL usa CRÓNICAS, TypeScript usa CRONICOS
    TRATAMIENTOS_ESPECIALES: "TRATAMIENTOS ESPECIALES", // SQL usa espacio
  }
  return mapping[categoria] || categoria
}

/**
 * Convierte una categoría SQL a su formato TypeScript (con guiones bajos)
 */
export function categoriaTramiteFromSQL(sqlValue: string): CategoriaTramite {
  const mapping: Record<string, CategoriaTramite> = {
    "DIABETES": "DIABETES",
    "DISCAPACIDAD": "DISCAPACIDAD",
    "SALUD SEXUAL": "SALUD_SEXUAL",
    "PROTESIS": "PROTESIS",
    "CRÓNICAS": "CRONICOS",
    "CRONICOS": "CRONICOS",
    "TRATAMIENTOS ESPECIALES": "TRATAMIENTOS_ESPECIALES",
  }
  return mapping[sqlValue] || (sqlValue as CategoriaTramite)
}


