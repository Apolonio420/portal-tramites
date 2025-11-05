export type TramiteCategoria =
  | "DIABETES"
  | "DISCAPACIDAD"
  | "SALUD_SEXUAL"
  | "PROTESIS"
  | "CRONICOS"
  | "TRATAMIENTOS_ESPECIALES"

export type TipoArchivo = "pdf" | "jpg" | "png"

export interface DocumentoConfig {
  tipo: string
  label: string
  obligatorio: boolean
  accepts: TipoArchivo[]
  maxMB: number
  ayuda?: string
}

export interface TramiteConfig {
  titulo: string
  descripcion: string
  documentos: DocumentoConfig[]
  validadores?: Record<string, string>
}

export const TRAMITES_CATEGORIAS: TramiteCategoria[] = [
  "DIABETES",
  "DISCAPACIDAD",
  "SALUD_SEXUAL",
  "PROTESIS",
  "CRONICOS",
  "TRATAMIENTOS_ESPECIALES",
]

export const TRAMITES_CONFIG: Record<TramiteCategoria, TramiteConfig> = {
  DIABETES: {
    titulo: "Diabetes",
    descripcion: "Trámites relacionados con cobertura de diabetes y medicamentos",
    documentos: [
      {
        tipo: "dni",
        label: "DNI (Frente y Dorso)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Fotocopia legible del documento de identidad por ambas caras",
      },
      {
        tipo: "pedido_medico",
        label: "Pedido Médico",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Prescripción médica actualizada (máximo 6 meses de antigüedad)",
      },
      {
        tipo: "anexo_ii",
        label: "Anexo II",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Formulario médico Anexo II completo y firmado",
      },
      {
        tipo: "resumen_hc",
        label: "Resumen de Historia Clínica",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Resumen de historia clínica que acredite el diagnóstico",
      },
      {
        tipo: "estudios",
        label: "Estudios Complementarios",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Estudios de laboratorio, hemoglobina glicosilada, etc.",
      },
    ],
    validadores: {
      pedido_medico: "Debe tener fecha reciente (máximo 6 meses)",
      anexo_ii: "Debe estar completo y firmado por médico matriculado",
    },
  },
  DISCAPACIDAD: {
    titulo: "Discapacidad",
    descripcion: "Trámites relacionados con certificado de discapacidad y cobertura",
    documentos: [
      {
        tipo: "dni",
        label: "DNI (Frente y Dorso)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Fotocopia legible del documento de identidad por ambas caras",
      },
      {
        tipo: "cud",
        label: "Certificado Único de Discapacidad (CUD)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "CUD vigente y legible (verificar fecha de vencimiento)",
      },
      {
        tipo: "pedido_medico",
        label: "Pedido Médico",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Prescripción médica actualizada que justifique el trámite",
      },
      {
        tipo: "resumen_hc",
        label: "Resumen de Historia Clínica",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Resumen de historia clínica relacionado con la discapacidad",
      },
      {
        tipo: "estudios",
        label: "Estudios Complementarios",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Estudios médicos, informes técnicos, etc.",
      },
    ],
    validadores: {
      cud: "El CUD debe estar vigente",
      pedido_medico: "Debe estar relacionado con la discapacidad certificada",
    },
  },
  SALUD_SEXUAL: {
    titulo: "Salud Sexual y Reproductiva",
    descripcion: "Trámites relacionados con salud sexual y reproductiva",
    documentos: [
      {
        tipo: "dni",
        label: "DNI (Frente y Dorso)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Fotocopia legible del documento de identidad por ambas caras",
      },
      {
        tipo: "pedido_medico",
        label: "Pedido Médico",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Prescripción médica actualizada (máximo 3 meses de antigüedad)",
      },
      {
        tipo: "resumen_hc",
        label: "Resumen de Historia Clínica",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Resumen de consulta médica relacionada",
      },
      {
        tipo: "estudios",
        label: "Estudios Complementarios",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Estudios de laboratorio, ecografías, etc.",
      },
    ],
    validadores: {
      pedido_medico: "Debe tener fecha reciente (máximo 3 meses)",
    },
  },
  PROTESIS: {
    titulo: "Prótesis y Órtesis",
    descripcion: "Trámites relacionados con prótesis, órtesis y ayudas técnicas",
    documentos: [
      {
        tipo: "dni",
        label: "DNI (Frente y Dorso)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Fotocopia legible del documento de identidad por ambas caras",
      },
      {
        tipo: "pedido_medico",
        label: "Pedido Médico",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Prescripción médica detallada con especificaciones técnicas",
      },
      {
        tipo: "presupuesto",
        label: "Presupuesto del Proveedor",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Presupuesto oficial del proveedor autorizado",
      },
      {
        tipo: "resumen_hc",
        label: "Resumen de Historia Clínica",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Resumen que justifique la necesidad de la prótesis/órtesis",
      },
      {
        tipo: "estudios",
        label: "Estudios Complementarios",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Estudios médicos, informes de kinesiología, etc.",
      },
    ],
    validadores: {
      pedido_medico: "Debe incluir especificaciones técnicas detalladas",
      presupuesto: "Debe ser de proveedor autorizado",
    },
  },
  CRONICOS: {
    titulo: "Enfermedades Crónicas",
    descripcion: "Trámites relacionados con enfermedades crónicas y tratamientos continuos",
    documentos: [
      {
        tipo: "dni",
        label: "DNI (Frente y Dorso)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Fotocopia legible del documento de identidad por ambas caras",
      },
      {
        tipo: "pedido_medico",
        label: "Pedido Médico",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Prescripción médica actualizada (máximo 6 meses de antigüedad)",
      },
      {
        tipo: "anexo_ii",
        label: "Anexo II",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Formulario médico Anexo II completo y firmado",
      },
      {
        tipo: "resumen_hc",
        label: "Resumen de Historia Clínica",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Resumen de historia clínica que acredite el diagnóstico crónico",
      },
      {
        tipo: "estudios",
        label: "Estudios Complementarios",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Estudios de laboratorio, imágenes, etc.",
      },
    ],
    validadores: {
      pedido_medico: "Debe tener fecha reciente (máximo 6 meses)",
      anexo_ii: "Debe estar completo y firmado por médico matriculado",
    },
  },
  TRATAMIENTOS_ESPECIALES: {
    titulo: "Tratamientos Especiales",
    descripcion: "Trámites relacionados con tratamientos especiales y de alto costo",
    documentos: [
      {
        tipo: "dni",
        label: "DNI (Frente y Dorso)",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Fotocopia legible del documento de identidad por ambas caras",
      },
      {
        tipo: "pedido_medico",
        label: "Pedido Médico",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Prescripción médica detallada con justificación del tratamiento",
      },
      {
        tipo: "resumen_hc",
        label: "Resumen de Historia Clínica",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Resumen completo de historia clínica que justifique el tratamiento especial",
      },
      {
        tipo: "estudios",
        label: "Estudios Complementarios",
        obligatorio: true,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Todos los estudios necesarios para evaluar el tratamiento",
      },
      {
        tipo: "informe_medico",
        label: "Informe Médico Detallado",
        obligatorio: false,
        accepts: ["pdf", "jpg", "png"],
        maxMB: 10,
        ayuda: "Informe médico adicional que detalle la necesidad del tratamiento",
      },
    ],
    validadores: {
      pedido_medico: "Debe incluir justificación médica detallada",
      resumen_hc: "Debe ser completo y actualizado",
      estudios: "Deben ser estudios recientes y relevantes",
    },
  },
}

/**
 * Obtiene la configuración completa de un trámite por categoría
 * @param categoria - Categoría del trámite
 * @returns Configuración del trámite
 */
export function getTramiteConfig(categoria: TramiteCategoria): TramiteConfig {
  const config = TRAMITES_CONFIG[categoria]
  if (!config) {
    throw new Error(`Categoría de trámite no encontrada: ${categoria}`)
  }
  return config
}

/**
 * Obtiene la lista de documentos requeridos para una categoría
 * @param categoria - Categoría del trámite
 * @returns Array de documentos configurados
 */
export function getDocsFor(categoria: TramiteCategoria): DocumentoConfig[] {
  const config = getTramiteConfig(categoria)
  return config.documentos
}

/**
 * Obtiene solo los documentos obligatorios para una categoría
 * @param categoria - Categoría del trámite
 * @returns Array de documentos obligatorios
 */
export function getDocsObligatorios(categoria: TramiteCategoria): DocumentoConfig[] {
  return getDocsFor(categoria).filter((doc) => doc.obligatorio)
}

/**
 * Obtiene solo los documentos opcionales para una categoría
 * @param categoria - Categoría del trámite
 * @returns Array de documentos opcionales
 */
export function getDocsOpcionales(categoria: TramiteCategoria): DocumentoConfig[] {
  return getDocsFor(categoria).filter((doc) => !doc.obligatorio)
}

/**
 * Verifica si una categoría es válida
 * @param categoria - Categoría a verificar
 * @returns true si es válida, false en caso contrario
 */
export function isCategoriaValida(categoria: string): categoria is TramiteCategoria {
  return TRAMITES_CATEGORIAS.includes(categoria as TramiteCategoria)
}

/**
 * Convierte tipo de archivo a MIME type
 * @param tipo - Tipo de archivo (pdf, jpg, png)
 * @returns MIME type correspondiente
 */
export function getMimeType(tipo: TipoArchivo): string {
  const mimeTypes: Record<TipoArchivo, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    png: "image/png",
  }
  return mimeTypes[tipo]
}

/**
 * Convierte MIME type a tipo de archivo
 * @param mimeType - MIME type del archivo
 * @returns Tipo de archivo o null si no es válido
 */
export function getTipoFromMime(mimeType: string): TipoArchivo | null {
  const mimeToTipo: Record<string, TipoArchivo> = {
    "application/pdf": "pdf",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
  }
  return mimeToTipo[mimeType] || null
}

/**
 * Valida si un archivo cumple con los requisitos de un documento
 * @param categoria - Categoría del trámite
 * @param tipoDocumento - Tipo de documento
 * @param mimeType - MIME type del archivo
 * @param tamanioBytes - Tamaño del archivo en bytes
 * @returns Objeto con resultado de validación
 */
export function validarDocumento(
  categoria: TramiteCategoria,
  tipoDocumento: string,
  mimeType: string,
  tamanioBytes: number,
): { valido: boolean; error?: string } {
  const docs = getDocsFor(categoria)
  const docConfig = docs.find((d) => d.tipo === tipoDocumento)

  if (!docConfig) {
    return { valido: false, error: `Tipo de documento no válido para esta categoría: ${tipoDocumento}` }
  }

  const tipoArchivo = getTipoFromMime(mimeType)
  if (!tipoArchivo || !docConfig.accepts.includes(tipoArchivo)) {
    return {
      valido: false,
      error: `Tipo de archivo no permitido. Permitidos: ${docConfig.accepts.join(", ")}`,
    }
  }

  const tamanioMB = tamanioBytes / (1024 * 1024)
  if (tamanioMB > docConfig.maxMB) {
    return {
      valido: false,
      error: `El archivo excede el tamaño máximo de ${docConfig.maxMB}MB`,
    }
  }

  return { valido: true }
}


