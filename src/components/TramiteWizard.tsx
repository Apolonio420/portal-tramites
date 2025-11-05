"use client"

import React, { useState, useEffect, useCallback, useRef } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useRouter, useSearchParams } from "next/navigation"
import { Stepper, type StepProps } from "@/src/components/Stepper"
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Form } from "@/components/ui/form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
} from "lucide-react"
import { toast } from "sonner"
import {
  getTramiteConfig,
  getDocsObligatorios,
  getDocsOpcionales,
  type TramiteCategoria,
  getMimeType,
  validarDocumento,
} from "@/src/config/tramites"
import { ConfirmationCard } from "@/src/components/ConfirmationCard"
import { cn } from "@/lib/utils"

interface TramiteWizardProps {
  categoria: TramiteCategoria
  solicitudId?: string // Para editar borrador existente
  onComplete?: (solicitudId: string, numeroExpediente?: string) => void
}

// Provincias argentinas
const PROVINCIAS = [
  "Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
  "Capital Federal",
]

// Delegaciones (ejemplo)
const DELEGACIONES = [
  "Delegación Central",
  "Delegación Norte",
  "Delegación Sur",
  "Delegación Córdoba",
  "Delegación Rosario",
]

const PASOS: StepProps[] = [
  { title: "Datos Personales", description: "Complete sus datos" },
  { title: "Datos del Trámite", description: "Información adicional" },
  { title: "Documentos", description: "Suba los documentos requeridos" },
  { title: "Declaraciones", description: "Acepte las declaraciones" },
  { title: "Revisión", description: "Revise y envíe" },
]

// Esquema de validación por paso
const crearEsquemaPaso1 = () =>
  z.object({
    dni: z.string().min(7, "El DNI debe tener al menos 7 dígitos").max(8, "El DNI no puede tener más de 8 dígitos"),
    credencial: z.string().optional(),
    nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    apellido: z.string().optional(),
    telefono: z.string().min(10, "El teléfono debe tener al menos 10 dígitos"),
    email: z.string().email("Email inválido").optional().or(z.literal("")),
  })

const crearEsquemaPaso2 = (categoria: TramiteCategoria) => {
  const base = z.object({
    provincia: z.string().min(1, "Seleccione una provincia"),
    delegacion: z.string().optional(),
    subtipo: z.string().optional(),
  })

  // Agregar switches según categoría
  const switches: Record<string, z.ZodBoolean> = {}
  if (categoria === "DIABETES") {
    switches.tiene_obra_social = z.boolean().optional()
    switches.monitoreo_glucemia = z.boolean().optional()
  }
  if (categoria === "DISCAPACIDAD") {
    switches.tiene_cud = z.boolean().optional()
    switches.requiere_acompanante = z.boolean().optional()
  }

  return base.extend(switches)
}

const crearEsquemaPaso3 = (categoria: TramiteCategoria) => {
  const docsObligatorios = getDocsObligatorios(categoria)
  const validaciones: Record<string, z.ZodTypeAny> = {}

  docsObligatorios.forEach((doc) => {
    validaciones[`doc_${doc.tipo}`] = z.instanceof(File, {
      message: `${doc.label} es requerido`,
    })
  })

  return z.object(validaciones)
}

const crearEsquemaPaso4 = () =>
  z.object({
    consentimiento: z.boolean().refine((val) => val === true, "Debe aceptar el consentimiento"),
    ip: z.string().optional(),
    timestamp: z.string().optional(),
  })

type FormDataPaso1 = z.infer<ReturnType<typeof crearEsquemaPaso1>>
type FormDataPaso2 = z.infer<ReturnType<typeof crearEsquemaPaso2>>
type FormDataPaso3 = z.infer<ReturnType<typeof crearEsquemaPaso3>>
type FormDataPaso4 = z.infer<ReturnType<typeof crearEsquemaPaso4>>

interface DocumentoSubido {
  tipo: string
  file: File
  uploadId?: string
  uploading: boolean
}

export function TramiteWizard({ categoria, solicitudId: solicitudIdProp, onComplete }: TramiteWizardProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const solicitudIdFromQuery = searchParams.get("id")
  const solicitudIdEdit = solicitudIdProp || solicitudIdFromQuery || null

  const [currentStep, setCurrentStep] = useState(0)
  const [solicitudId, setSolicitudId] = useState<string | null>(solicitudIdEdit)
  const [numeroExpediente, setNumeroExpediente] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [documentosSubidos, setDocumentosSubidos] = useState<Record<string, DocumentoSubido>>({})
  const [personaData, setPersonaData] = useState<{
    dni?: string
    nombre?: string
    apellido?: string
    telefono?: string
    email?: string
  } | null>(null)
  const [loadingPersona, setLoadingPersona] = useState(true)
  const autosaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const config = getTramiteConfig(categoria)
  const documentosObligatorios = getDocsObligatorios(categoria)
  const documentosOpcionales = getDocsOpcionales(categoria)

  // Formularios por paso
  const formPaso1 = useForm<FormDataPaso1>({
    resolver: zodResolver(crearEsquemaPaso1()),
    defaultValues: {
      dni: "",
      credencial: "",
      nombre: "",
      apellido: "",
      telefono: "",
      email: "",
    },
  })

  const formPaso2 = useForm<FormDataPaso2>({
    resolver: zodResolver(crearEsquemaPaso2(categoria)),
    defaultValues: {
      provincia: "",
      delegacion: "",
      subtipo: "",
    },
  })

  const formPaso3 = useForm<FormDataPaso3>({
    resolver: zodResolver(crearEsquemaPaso3(categoria)),
  })

  const formPaso4 = useForm<FormDataPaso4>({
    resolver: zodResolver(crearEsquemaPaso4()),
    defaultValues: {
      consentimiento: false,
    },
  })

  // Cargar datos de persona al montar
  useEffect(() => {
    const cargarPersona = async () => {
      try {
        const response = await fetch("/api/persona")
        if (response.ok) {
          const data = await response.json()
          if (data.persona) {
            setPersonaData({
              dni: data.persona.dni,
              nombre: data.persona.nombre,
              apellido: data.persona.apellido || "",
              telefono: data.persona.telefono || "",
              email: data.persona.email || "",
            })
            // Autocompletar formulario
            formPaso1.reset({
              dni: data.persona.dni || "",
              nombre: data.persona.nombre || "",
              apellido: data.persona.apellido || "",
              telefono: data.persona.telefono || "",
              email: data.persona.email || "",
            })
          }
        }
      } catch (error) {
        console.error("Error cargando datos de persona:", error)
      } finally {
        setLoadingPersona(false)
      }
    }

    cargarPersona()
  }, [])

  // Cargar solicitud existente si hay ID
  useEffect(() => {
    if (solicitudIdEdit) {
      const cargarSolicitud = async () => {
        try {
          const response = await fetch(`/api/solicitudes/${solicitudIdEdit}`)
          if (response.ok) {
            const data = await response.json()
            if (data.estado === "borrador") {
              setSolicitudId(data.id)
              // Cargar datos del formulario si existen
              if (data.datos_adicionales) {
                formPaso2.reset(data.datos_adicionales)
              }
              // Cargar documentos ya subidos
              if (data.documentos && data.documentos.length > 0) {
                // Los documentos ya subidos se mostrarán en el paso 3
              }
            }
          }
        } catch (error) {
          console.error("Error cargando solicitud:", error)
        }
      }
      cargarSolicitud()
    }
  }, [solicitudIdEdit])

  // Autosave de borrador
  const autosaveBorrador = useCallback(async () => {
    if (currentStep < 2) return // Solo autosave después del paso 2

    const datosPersonales = formPaso1.getValues()
    const datosTramite = formPaso2.getValues()

    try {
      const personaInput = {
        dni: datosPersonales.dni,
        nombre: datosPersonales.nombre,
        apellido: datosPersonales.apellido,
        telefono: datosPersonales.telefono,
        email: datosPersonales.email,
      }

      let id = solicitudId
      if (!id) {
        // Crear solicitud nueva
        const response = await fetch("/api/solicitudes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoria,
            personaInput,
            datos_adicionales: {
              ...datosTramite,
              credencial: datosPersonales.credencial,
            },
          }),
        })

        if (response.ok) {
          const data = await response.json()
          id = data.id
          setSolicitudId(id)
        }
      } else {
        // Actualizar solicitud existente
        await fetch(`/api/solicitudes/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personaInput,
            datos_adicionales: {
              ...datosTramite,
              credencial: datosPersonales.credencial,
            },
          }),
        })
      }
    } catch (error) {
      console.error("Error en autosave:", error)
      // No mostrar error al usuario para autosave silencioso
    }
  }, [currentStep, formPaso1, formPaso2, solicitudId, categoria])

  // Autosave después de cambios
  useEffect(() => {
    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current)
    }

    if (currentStep >= 1 && solicitudId) {
      autosaveTimeoutRef.current = setTimeout(() => {
        autosaveBorrador()
      }, 2000) // Autosave después de 2 segundos de inactividad
    }

    return () => {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current)
      }
    }
  }, [formPaso1.watch(), formPaso2.watch(), currentStep, autosaveBorrador, solicitudId])

  // Obtener IP del usuario
  const obtenerIP = async (): Promise<string> => {
    try {
      const response = await fetch("https://api.ipify.org?format=json")
      const data = await response.json()
      return data.ip
    } catch {
      return "N/A"
    }
  }

  const handleNext = async () => {
    let isValid = false

    switch (currentStep) {
      case 0:
        isValid = await formPaso1.trigger()
        if (isValid) {
          // Crear/actualizar persona y solicitud
          const datosPersonales = formPaso1.getValues()
          try {
            const personaInput = {
              dni: datosPersonales.dni,
              nombre: datosPersonales.nombre,
              apellido: datosPersonales.apellido,
              telefono: datosPersonales.telefono,
              email: datosPersonales.email,
            }

            let id = solicitudId
            if (!id) {
              const response = await fetch("/api/solicitudes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  categoria,
                  personaInput,
                  datos_adicionales: {
                    credencial: datosPersonales.credencial,
                  },
                }),
              })

              if (!response.ok) {
                const error = await response.json()
                toast.error(error.error || "Error al crear la solicitud")
                return
              }

              const data = await response.json()
              id = data.id
              setSolicitudId(id)
              toast.success("Solicitud creada correctamente")
            }

            setCurrentStep(currentStep + 1)
          } catch (error: any) {
            toast.error(error.message || "Error al procesar")
          }
        }
        break

      case 1:
        isValid = await formPaso2.trigger()
        if (isValid) {
          setCurrentStep(currentStep + 1)
        }
        break

      case 2:
        // Validar que todos los documentos obligatorios estén subidos
        const todosObligatoriosSubidos = documentosObligatorios.every(
          (doc) => documentosSubidos[doc.tipo] && documentosSubidos[doc.tipo].uploadId,
        )
        if (!todosObligatoriosSubidos) {
          toast.error("Debe subir todos los documentos obligatorios")
          return
        }
        setCurrentStep(currentStep + 1)
        break

      case 3:
        isValid = await formPaso4.trigger()
        if (isValid) {
          // Obtener IP y timestamp
          const ip = await obtenerIP()
          formPaso4.setValue("ip", ip)
          formPaso4.setValue("timestamp", new Date().toISOString())
          setCurrentStep(currentStep + 1)
        }
        break

      case 4:
        // Enviar solicitud
        await handleSubmit()
        break
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleFileUpload = async (tipo: string, file: File) => {
    // Validar documento antes de subir
    const validacion = validarDocumento(categoria, tipo, file.type, file.size)
    if (!validacion.valido) {
      toast.error(validacion.error || "Documento no válido")
      return
    }

    // Crear solicitud si no existe
    let id = solicitudId
    if (!id) {
      const datosPersonales = formPaso1.getValues()
      const personaInput = {
        dni: datosPersonales.dni,
        nombre: datosPersonales.nombre,
        apellido: datosPersonales.apellido,
        telefono: datosPersonales.telefono,
        email: datosPersonales.email,
      }

      try {
        const response = await fetch("/api/solicitudes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            categoria,
            personaInput,
            datos_adicionales: {
              credencial: datosPersonales.credencial,
            },
          }),
        })

        if (!response.ok) {
          const error = await response.json()
          toast.error(error.error || "Error al crear la solicitud")
          return
        }

        const data = await response.json()
        id = data.id
        setSolicitudId(id)
      } catch (error: any) {
        toast.error(error.message || "Error al crear la solicitud")
        return
      }
    }

    // Marcar como subiendo
    setDocumentosSubidos((prev) => ({
      ...prev,
      [tipo]: { tipo, file, uploading: true },
    }))

    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("tipo", tipo)

      const response = await fetch(`/api/solicitudes/${id}/documentos`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Error al subir el documento")
      }

      const documento = await response.json()
      toast.success(`Documento ${tipo} subido correctamente`)

      setDocumentosSubidos((prev) => ({
        ...prev,
        [tipo]: { tipo, file, uploadId: documento.id, uploading: false },
      }))
    } catch (error: any) {
      toast.error(error.message || "Error al subir el documento")
      setDocumentosSubidos((prev) => {
        const updated = { ...prev }
        delete updated[tipo]
        return updated
      })
    }
  }

  const handleSubmit = async () => {
    setIsLoading(true)
    try {
      if (!solicitudId) {
        toast.error("Error: No se pudo crear la solicitud")
        return
      }

      // Validar que todos los documentos obligatorios estén subidos
      const todosObligatoriosSubidos = documentosObligatorios.every(
        (doc) => documentosSubidos[doc.tipo] && documentosSubidos[doc.tipo].uploadId,
      )

      if (!todosObligatoriosSubidos) {
        toast.error("Debe subir todos los documentos obligatorios")
        setIsLoading(false)
        return
      }

      // Enviar solicitud
      const response = await fetch(`/api/solicitudes/${solicitudId}/accion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo: "enviar",
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Error al enviar la solicitud")
      }

      // Obtener número de expediente
      const solicitudResponse = await fetch(`/api/solicitudes/${solicitudId}`)
      const solicitud = await solicitudResponse.json()
      setNumeroExpediente(solicitud.numero_expediente)

      toast.success("Trámite enviado exitosamente")

      if (onComplete) {
        onComplete(solicitudId, solicitud.numero_expediente)
      }
    } catch (error: any) {
      console.error("Error:", error)
      toast.error(error.message || "Error al procesar la solicitud")
    } finally {
      setIsLoading(false)
    }
  }

  // Dropzone Component
  const Dropzone = ({
    tipo,
    label,
    obligatorio,
    ayuda,
    accepts,
    maxMB,
  }: {
    tipo: string
    label: string
    obligatorio: boolean
    ayuda?: string
    accepts: string[]
    maxMB: number
  }) => {
    const [isDragging, setIsDragging] = useState(false)
    const documento = documentosSubidos[tipo]
    const inputId = `file-input-${tipo}`
    const labelId = `file-label-${tipo}`
    const descriptionId = ayuda ? `file-description-${tipo}` : undefined

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) {
        handleFileUpload(tipo, file)
      }
    }

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        handleFileUpload(tipo, file)
      }
    }

    const acceptTypes = accepts.map(getMimeType).join(",")

    return (
      <div className="space-y-2">
        <Label id={labelId} htmlFor={inputId}>
          {label}
          {obligatorio && <span className="text-destructive ml-1" aria-label="requerido">*</span>}
        </Label>
        {ayuda && (
          <FormDescription id={descriptionId}>
            {ayuda}
          </FormDescription>
        )}
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-6 transition-colors focus-within:ring-2 focus-within:ring-[#00613c] focus-within:ring-offset-2",
            isDragging && "border-[#00613c] bg-green-50",
            documento?.uploadId && "border-green-600 bg-green-50",
            !documento && "border-gray-400 hover:border-gray-500",
          )}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          role="region"
          aria-labelledby={labelId}
          aria-describedby={descriptionId}
        >
          {documento?.uploading ? (
            <div className="flex flex-col items-center gap-2" role="status" aria-live="polite">
              <Loader2 className="h-8 w-8 animate-spin text-[#00613c]" aria-hidden="true" />
              <p className="text-sm text-gray-700">Subiendo archivo...</p>
            </div>
          ) : documento?.uploadId ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-700" aria-hidden="true" />
                <span className="text-sm font-medium text-gray-900">{documento.file.name}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDocumentosSubidos((prev) => {
                    const updated = { ...prev }
                    delete updated[tipo]
                    return updated
                  })
                }}
                aria-label={`Eliminar ${label}`}
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-gray-600" aria-hidden="true" />
              <p className="text-sm text-gray-700">
                Arrastre un archivo aquí o{" "}
                <label htmlFor={inputId} className="text-[#00613c] cursor-pointer hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00613c] focus-visible:ring-offset-2 rounded px-1">
                  seleccione un archivo
                </label>
              </p>
              <p className="text-xs text-gray-600">
                Formatos: {accepts.join(", ").toUpperCase()} • Máximo: {maxMB}MB
              </p>
              <input
                id={inputId}
                type="file"
                accept={acceptTypes}
                onChange={handleFileSelect}
                className="sr-only"
                aria-describedby={descriptionId}
                aria-required={obligatorio}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  if (loadingPersona) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-[#00613c]" />
      </div>
    )
  }

  if (numeroExpediente) {
    return (
      <ConfirmationCard
        titulo="Trámite Enviado Exitosamente"
        mensaje="Su trámite ha sido procesado correctamente"
        numeroExpediente={numeroExpediente}
        solicitudId={solicitudId || undefined}
      />
    )
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <Stepper currentStep={currentStep} steps={PASOS} className="mb-8" />

      <div className="space-y-6">
        {/* Paso 1: Datos Personales */}
        {currentStep === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Datos Personales</CardTitle>
              <CardDescription>Complete sus datos de contacto</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...formPaso1}>
                <form className="space-y-4">
                  <FormField
                    control={formPaso1.control}
                    name="dni"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          DNI <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="12345678" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={formPaso1.control}
                    name="credencial"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Número de Credencial</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Opcional" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={formPaso1.control}
                      name="nombre"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Nombre <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={formPaso1.control}
                      name="apellido"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Apellido</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={formPaso1.control}
                    name="telefono"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Teléfono <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input {...field} type="tel" placeholder="1123456789" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={formPaso1.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input {...field} type="email" placeholder="correo@ejemplo.com" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {/* Paso 2: Datos del Trámite */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Datos del Trámite</CardTitle>
              <CardDescription>Información adicional requerida</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...formPaso2}>
                <form className="space-y-4">
                  <FormField
                    control={formPaso2.control}
                    name="provincia"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Provincia <span className="text-destructive">*</span>
                        </FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Seleccione una provincia" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PROVINCIAS.map((prov) => (
                              <SelectItem key={prov} value={prov}>
                                {prov}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={formPaso2.control}
                    name="delegacion"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Delegación</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Seleccione una delegación (opcional)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {DELEGACIONES.map((del) => (
                              <SelectItem key={del} value={del}>
                                {del}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={formPaso2.control}
                    name="subtipo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subtipo (opcional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Especifique si aplica" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Switches según categoría */}
                  {categoria === "DIABETES" && (
                    <>
                      <FormField
                        control={formPaso2.control}
                        name="tiene_obra_social"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel>¿Tiene obra social?</FormLabel>
                              <FormDescription>Tiene cobertura de otra obra social</FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={formPaso2.control}
                        name="monitoreo_glucemia"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel>¿Requiere monitoreo de glucemia?</FormLabel>
                              <FormDescription>Requiere tiras reactivas para monitoreo</FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </>
                  )}

                  {categoria === "DISCAPACIDAD" && (
                    <>
                      <FormField
                        control={formPaso2.control}
                        name="tiene_cud"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel>¿Tiene CUD vigente?</FormLabel>
                              <FormDescription>Certificado Único de Discapacidad</FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={formPaso2.control}
                        name="requiere_acompanante"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel>¿Requiere acompañante?</FormLabel>
                              <FormDescription>Requiere acompañante para viajes</FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </>
                  )}
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {/* Paso 3: Documentos */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Documentación Requerida</CardTitle>
              <CardDescription>Suba los documentos según corresponda</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Documentos Obligatorios */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Documentos Obligatorios</h3>
                <div className="space-y-4">
                  {documentosObligatorios.map((doc) => (
                    <Dropzone
                      key={doc.tipo}
                      tipo={doc.tipo}
                      label={doc.label}
                      obligatorio={doc.obligatorio}
                      ayuda={doc.ayuda}
                      accepts={doc.accepts}
                      maxMB={doc.maxMB}
                    />
                  ))}
                </div>
              </div>

              {/* Documentos Opcionales */}
              {documentosOpcionales.length > 0 && (
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold mb-4">Documentos Opcionales</h3>
                  <div className="space-y-4">
                    {documentosOpcionales.map((doc) => (
                      <Dropzone
                        key={doc.tipo}
                        tipo={doc.tipo}
                        label={doc.label}
                        obligatorio={doc.obligatorio}
                        ayuda={doc.ayuda}
                        accepts={doc.accepts}
                        maxMB={doc.maxMB}
                      />
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Paso 4: Declaraciones */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Declaraciones y Consentimiento</CardTitle>
              <CardDescription>Lea y acepte las siguientes declaraciones</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...formPaso4}>
                <form className="space-y-4">
                  <FormField
                    control={formPaso4.control}
                    name="consentimiento"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Declaro bajo juramento que los datos y documentos presentados son verídicos y completos.
                            Autorizo a OSPRERA a verificar la información y utilizar mis datos para el procesamiento
                            de este trámite.
                            <span className="text-destructive ml-1">*</span>
                          </FormLabel>
                          <FormDescription>
                            Al aceptar, se registrará su IP y timestamp como parte del proceso de declaración jurada.
                          </FormDescription>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

        {/* Paso 5: Revisión */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Revisión Final</CardTitle>
              <CardDescription>Revise la información antes de enviar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Datos Personales */}
              <div>
                <h4 className="font-semibold mb-2 text-gray-900">Datos Personales</h4>
                <div className="text-sm space-y-1 bg-gray-50 p-4 rounded">
                  <p className="text-gray-900">
                    <strong>DNI:</strong> {formPaso1.watch("dni")}
                  </p>
                  <p className="text-gray-900">
                    <strong>Nombre:</strong> {formPaso1.watch("nombre")} {formPaso1.watch("apellido")}
                  </p>
                  <p className="text-gray-900">
                    <strong>Teléfono:</strong> {formPaso1.watch("telefono")}
                  </p>
                  {formPaso1.watch("email") && (
                    <p className="text-gray-900">
                      <strong>Email:</strong> {formPaso1.watch("email")}
                    </p>
                  )}
                  {formPaso1.watch("credencial") && (
                    <p className="text-gray-900">
                      <strong>Credencial:</strong> {formPaso1.watch("credencial")}
                    </p>
                  )}
                </div>
              </div>

              {/* Datos del Trámite */}
              <div>
                <h4 className="font-semibold mb-2 text-gray-900">Datos del Trámite</h4>
                <div className="text-sm space-y-1 bg-gray-50 p-4 rounded">
                  <p className="text-gray-900">
                    <strong>Categoría:</strong> {config.titulo}
                  </p>
                  <p className="text-gray-900">
                    <strong>Provincia:</strong> {formPaso2.watch("provincia")}
                  </p>
                  {formPaso2.watch("delegacion") && (
                    <p className="text-gray-900">
                      <strong>Delegación:</strong> {formPaso2.watch("delegacion")}
                    </p>
                  )}
                  {formPaso2.watch("subtipo") && (
                    <p className="text-gray-900">
                      <strong>Subtipo:</strong> {formPaso2.watch("subtipo")}
                    </p>
                  )}
                </div>
              </div>

              {/* Documentos */}
              <div>
                <h4 className="font-semibold mb-2 text-gray-900">Documentos</h4>
                <div className="space-y-2" role="list" aria-label="Estado de documentos">
                  {config.documentos.map((doc) => {
                    const documento = documentosSubidos[doc.tipo]
                    return (
                      <div key={doc.tipo} className="flex items-center gap-2 text-sm text-gray-900" role="listitem">
                        {documento?.uploadId ? (
                          <CheckCircle2 className="h-4 w-4 text-green-700" aria-hidden="true" aria-label="Documento subido" />
                        ) : (
                          <XCircle className="h-4 w-4 text-gray-600" aria-hidden="true" aria-label="Documento faltante" />
                        )}
                        <span>
                          {doc.label}
                          {doc.obligatorio && <span className="text-destructive ml-1" aria-label="requerido">*</span>}
                        </span>
                        {documento?.uploadId && (
                          <span className="text-xs text-gray-600">({documento.file.name})</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navegación */}
        <div className="flex justify-between pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0 || isLoading}
            aria-label="Volver al paso anterior"
          >
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Anterior
          </Button>

          {currentStep < PASOS.length - 1 ? (
            <Button type="button" onClick={handleNext} disabled={isLoading} aria-label="Avanzar al siguiente paso">
              Siguiente
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} disabled={isLoading} aria-label="Enviar trámite">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  <span aria-live="polite">Enviando...</span>
                </>
              ) : (
                <>
                  Enviar Trámite
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

