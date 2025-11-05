import { z } from "zod"

export type TramiteCategoria =
  | "DIABETES"
  | "DISCAPACIDAD"
  | "SALUD SEXUAL"
  | "PRÓTESIS"
  | "CRÓNICAS"
  | "TRATAMIENTOS ESPECIALES"

export interface DocumentoRequerido {
  codigo: string
  nombre: string
  descripcion?: string
  requerido: boolean
  tiposPermitidos?: string[]
  tamanioMaximoMB?: number
}

export interface TramiteConfig {
  categoria: TramiteCategoria
  nombre: string
  descripcion: string
  documentos: DocumentoRequerido[]
  camposAdicionales?: Array<{
    nombre: string
    tipo: "text" | "textarea" | "select" | "date" | "number"
    label: string
    required: boolean
    opciones?: string[]
    validacion?: z.ZodTypeAny
  }>
}

export const TRAMITES_CONFIG: Record<TramiteCategoria, TramiteConfig> = {
  DIABETES: {
    categoria: "DIABETES",
    nombre: "Diabetes",
    descripcion: "Trámites relacionados con cobertura de diabetes",
    documentos: [
      {
        codigo: "anexo_ii",
        nombre: "Anexo II",
        descripcion: "Formulario médico Anexo II",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "dni",
        nombre: "DNI",
        descripcion: "Fotocopia del documento de identidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 3,
      },
      {
        codigo: "estudios",
        nombre: "Estudios médicos",
        descripcion: "Estudios complementarios (opcional)",
        requerido: false,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 10,
      },
    ],
  },
  DISCAPACIDAD: {
    categoria: "DISCAPACIDAD",
    nombre: "Discapacidad",
    descripcion: "Trámites relacionados con discapacidad",
    documentos: [
      {
        codigo: "certificado_discapacidad",
        nombre: "Certificado de Discapacidad",
        descripcion: "Certificado oficial de discapacidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "dni",
        nombre: "DNI",
        descripcion: "Fotocopia del documento de identidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 3,
      },
      {
        codigo: "estudios",
        nombre: "Estudios médicos",
        descripcion: "Estudios complementarios (opcional)",
        requerido: false,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 10,
      },
    ],
  },
  "SALUD SEXUAL": {
    categoria: "SALUD SEXUAL",
    nombre: "Salud Sexual",
    descripcion: "Trámites relacionados con salud sexual y reproductiva",
    documentos: [
      {
        codigo: "prescripcion",
        nombre: "Prescripción médica",
        descripcion: "Prescripción médica actualizada",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "dni",
        nombre: "DNI",
        descripcion: "Fotocopia del documento de identidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 3,
      },
    ],
  },
  PRÓTESIS: {
    categoria: "PRÓTESIS",
    nombre: "Prótesis",
    descripcion: "Trámites relacionados con prótesis y órtesis",
    documentos: [
      {
        codigo: "prescripcion",
        nombre: "Prescripción médica",
        descripcion: "Prescripción médica para prótesis",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "presupuesto",
        nombre: "Presupuesto",
        descripcion: "Presupuesto del proveedor",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "dni",
        nombre: "DNI",
        descripcion: "Fotocopia del documento de identidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 3,
      },
      {
        codigo: "estudios",
        nombre: "Estudios médicos",
        descripcion: "Estudios complementarios (opcional)",
        requerido: false,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 10,
      },
    ],
  },
  CRÓNICAS: {
    categoria: "CRÓNICAS",
    nombre: "Enfermedades Crónicas",
    descripcion: "Trámites relacionados con enfermedades crónicas",
    documentos: [
      {
        codigo: "anexo_ii",
        nombre: "Anexo II",
        descripcion: "Formulario médico Anexo II",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "dni",
        nombre: "DNI",
        descripcion: "Fotocopia del documento de identidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 3,
      },
      {
        codigo: "estudios",
        nombre: "Estudios médicos",
        descripcion: "Estudios complementarios (opcional)",
        requerido: false,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 10,
      },
    ],
  },
  "TRATAMIENTOS ESPECIALES": {
    categoria: "TRATAMIENTOS ESPECIALES",
    nombre: "Tratamientos Especiales",
    descripcion: "Trámites relacionados con tratamientos especiales",
    documentos: [
      {
        codigo: "prescripcion",
        nombre: "Prescripción médica",
        descripcion: "Prescripción médica detallada",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "justificacion",
        nombre: "Justificación médica",
        descripcion: "Justificación médica del tratamiento",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 5,
      },
      {
        codigo: "dni",
        nombre: "DNI",
        descripcion: "Fotocopia del documento de identidad",
        requerido: true,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 3,
      },
      {
        codigo: "estudios",
        nombre: "Estudios médicos",
        descripcion: "Estudios complementarios (opcional)",
        requerido: false,
        tiposPermitidos: ["application/pdf", "image/jpeg", "image/png"],
        tamanioMaximoMB: 10,
      },
    ],
  },
}

export const TRAMITES_CATEGORIAS = Object.values(TRAMITES_CONFIG).map((config) => ({
  codigo: config.categoria,
  nombre: config.nombre,
  descripcion: config.descripcion,
}))

export function getTramiteConfig(categoria: TramiteCategoria): TramiteConfig {
  return TRAMITES_CONFIG[categoria]
}

export function getDocumentosRequeridos(categoria: TramiteCategoria): DocumentoRequerido[] {
  return TRAMITES_CONFIG[categoria]?.documentos || []
}


