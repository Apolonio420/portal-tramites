"use client"

import { useState, useEffect } from "react"
import { Layout } from "@/src/components/Layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  FileText,
  ExternalLink,
  Loader2,
  Filter,
  Calendar,
} from "lucide-react"
import { toast } from "sonner"
import { getTramiteConfig, TRAMITES_CATEGORIAS, type TramiteCategoria } from "@/src/config/tramites"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface Solicitud {
  id: string
  numero_expediente: string | null
  categoria: TramiteCategoria
  estado: string
  observaciones: string | null
  created_at: string
  persona_id: string
  datos_adicionales?: {
    provincia?: string
    delegacion?: string
    subtipo?: string
  }
  personas: {
    nombre: string
    dni: string
    email: string | null
    telefono: string | null
  }
  documentos: Array<{
    id: string
    codigo_documento: string
    nombre_archivo: string
    estado: string
  }>
}

interface DocumentoDetalle {
  id: string
  codigo_documento: string
  nombre_archivo: string
  estado: string
  signedUrl?: string
}

export default function AdminQueueClient() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSolicitud, setSelectedSolicitud] = useState<Solicitud | null>(null)
  const [documentosDetalle, setDocumentosDetalle] = useState<DocumentoDetalle[]>([])
  const [loadingDocumentos, setLoadingDocumentos] = useState(false)
  const [processing, setProcessing] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Filtros
  const [filtroCategoria, setFiltroCategoria] = useState<string>("all")
  const [filtroEstado, setFiltroEstado] = useState<string>("all")
  const [filtroProvincia, setFiltroProvincia] = useState<string>("all")
  const [filtroFechaDesde, setFiltroFechaDesde] = useState<string>("")
  const [filtroFechaHasta, setFiltroFechaHasta] = useState<string>("")

  // Diálogos
  const [observarOpen, setObservarOpen] = useState(false)
  const [rechazarOpen, setRechazarOpen] = useState(false)
  const [motivoObservacion, setMotivoObservacion] = useState("")
  const [faltantesObservacion, setFaltantesObservacion] = useState<string[]>([])
  const [motivoRechazo, setMotivoRechazo] = useState("")

  useEffect(() => {
    cargarSolicitudes()
  }, [])

  const cargarSolicitudes = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/admin/queue")
      if (!response.ok) {
        if (response.status === 403) {
          toast.error("No tiene permisos para acceder a esta página")
          return
        }
        throw new Error("Error al cargar solicitudes")
      }

      const data = await response.json()
      setSolicitudes(data.solicitudes || [])
    } catch (error: any) {
      console.error("Error:", error)
      toast.error(error.message || "Error al cargar solicitudes")
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDrawer = async (solicitud: Solicitud) => {
    setSelectedSolicitud(solicitud)
    setDrawerOpen(true)
    setLoadingDocumentos(true)

    try {
      // Cargar detalles de la solicitud con documentos
      const response = await fetch(`/api/solicitudes/${solicitud.id}`)
      if (response.ok) {
        const detalle = await response.json()
        const docs = detalle.documentos || []

        // Obtener signedUrls para cada documento
        const docsConUrls = await Promise.all(
          docs.map(async (doc: any) => {
            try {
              const urlResponse = await fetch(`/api/documentos/${doc.id}/signed-url`)
              if (urlResponse.ok) {
                const urlData = await urlResponse.json()
                return { ...doc, signedUrl: urlData.url }
              }
            } catch {
              // Si falla, continuar sin URL
            }
            return doc
          }),
        )

        setDocumentosDetalle(docsConUrls)
      }
    } catch (error) {
      console.error("Error cargando documentos:", error)
      toast.error("Error al cargar documentos")
    } finally {
      setLoadingDocumentos(false)
    }
  }

  const handleAccion = async (tipo: "aprobar" | "observar" | "rechazar", motivo?: string, faltantes?: string[]) => {
    if (!selectedSolicitud) return

    setProcessing(selectedSolicitud.id)

    try {
      const body: any = { tipo }
      if (motivo) body.motivo = motivo
      if (faltantes && faltantes.length > 0) body.faltantes = faltantes

      const response = await fetch(`/api/solicitudes/${selectedSolicitud.id}/accion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Error al procesar la acción")
      }

      toast.success(`Solicitud ${tipo === "aprobar" ? "aprobada" : tipo === "observar" ? "observada" : "rechazada"} correctamente`)
      
      // Cerrar diálogos
      setObservarOpen(false)
      setRechazarOpen(false)
      setMotivoObservacion("")
      setFaltantesObservacion([])
      setMotivoRechazo("")
      setSelectedSolicitud(null)
      setDocumentosDetalle([])
      setDrawerOpen(false)

      // Refrescar tabla
      await cargarSolicitudes()
    } catch (error: any) {
      console.error("Error:", error)
      toast.error(error.message || "Error al procesar la acción")
    } finally {
      setProcessing(null)
    }
  }

  const calcularSLA = (createdAt: string): number => {
    const ahora = new Date()
    const creado = new Date(createdAt)
    const diffMs = ahora.getTime() - creado.getTime()
    return Math.floor(diffMs / (1000 * 60 * 60)) // Horas
  }

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "pendiente":
        return (
          <Badge variant="default" className="bg-blue-500">
            <Clock className="mr-1 h-3 w-3" />
            Pendiente
          </Badge>
        )
      case "observado":
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-700">
            <AlertCircle className="mr-1 h-3 w-3" />
            Observado
          </Badge>
        )
      default:
        return <Badge variant="secondary">{estado}</Badge>
    }
  }

  // Filtrar solicitudes
  const solicitudesFiltradas = solicitudes.filter((s) => {
    if (filtroCategoria !== "all" && s.categoria !== filtroCategoria) return false
    if (filtroEstado !== "all" && s.estado !== filtroEstado) return false
    if (filtroProvincia !== "all" && s.datos_adicionales?.provincia !== filtroProvincia) return false
    if (filtroFechaDesde) {
      const fechaDesde = new Date(filtroFechaDesde)
      const fechaCreacion = new Date(s.created_at)
      if (fechaCreacion < fechaDesde) return false
    }
    if (filtroFechaHasta) {
      const fechaHasta = new Date(filtroFechaHasta)
      fechaHasta.setHours(23, 59, 59, 999)
      const fechaCreacion = new Date(s.created_at)
      if (fechaCreacion > fechaHasta) return false
    }
    return true
  })

  // Ordenar por SLA (horas desde creación)
  solicitudesFiltradas.sort((a, b) => {
    const slaA = calcularSLA(a.created_at)
    const slaB = calcularSLA(b.created_at)
    return slaB - slaA // Mayor SLA primero
  })

  // Obtener provincias únicas
  const provincias = Array.from(
    new Set(solicitudes.map((s) => s.datos_adicionales?.provincia).filter(Boolean)),
  ).sort()

  // Obtener documentos esperados para una categoría
  const getDocumentosEsperados = (categoria: TramiteCategoria) => {
    const config = getTramiteConfig(categoria)
    return config.documentos.map((doc) => doc.tipo)
  }

  return (
    <Layout>
      <main className="flex min-h-[calc(100vh-200px)] flex-col p-4 sm:p-6 md:p-8 bg-gray-50">
        <div className="max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#00613c] mb-2">
              Cola de Revisión
            </h1>
            <p className="text-base sm:text-lg text-gray-600">
              Gestión de solicitudes pendientes y observadas
            </p>
          </div>

          {/* Filtros */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filtros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <Label>Categoría</Label>
                  <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {TRAMITES_CATEGORIAS.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {getTramiteConfig(cat).titulo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Estado</Label>
                  <Select value={filtroEstado} onValueChange={setFiltroEstado}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="pendiente">Pendiente</SelectItem>
                      <SelectItem value="observado">Observado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Provincia</Label>
                  <Select value={filtroProvincia} onValueChange={setFiltroProvincia}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {provincias.map((prov) => (
                        <SelectItem key={prov} value={prov}>
                          {prov}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Fecha Desde</Label>
                  <Input
                    type="date"
                    value={filtroFechaDesde}
                    onChange={(e) => setFiltroFechaDesde(e.target.value)}
                  />
                </div>

                <div>
                  <Label>Fecha Hasta</Label>
                  <Input
                    type="date"
                    value={filtroFechaHasta}
                    onChange={(e) => setFiltroFechaHasta(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabla */}
          {loading ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-[#00613c]" />
                <p className="mt-4 text-gray-600">Cargando solicitudes...</p>
              </CardContent>
            </Card>
          ) : solicitudesFiltradas.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-gray-600">No hay solicitudes que coincidan con los filtros</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Expediente</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead>Afiliado</TableHead>
                        <TableHead>Provincia</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead>SLA (horas)</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {solicitudesFiltradas.map((solicitud) => {
                        const sla = calcularSLA(solicitud.created_at)
                        const config = getTramiteConfig(solicitud.categoria)
                        return (
                          <TableRow key={solicitud.id}>
                            <TableCell className="font-mono font-semibold">
                              {solicitud.numero_expediente || "Sin número"}
                            </TableCell>
                            <TableCell>{config.titulo}</TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{solicitud.personas.nombre}</div>
                                <div className="text-sm text-gray-500">DNI: {solicitud.personas.dni}</div>
                              </div>
                            </TableCell>
                            <TableCell>{solicitud.datos_adicionales?.provincia || "-"}</TableCell>
                            <TableCell>{getEstadoBadge(solicitud.estado)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-gray-400" />
                                <span className={sla > 48 ? "text-red-600 font-semibold" : sla > 24 ? "text-yellow-600" : ""}>
                                  {sla}h
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {format(new Date(solicitud.created_at), "dd/MM/yyyy HH:mm", { locale: es })}
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenDrawer(solicitud)}
                              >
                                Ver Detalles
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Drawer */}
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerContent className="max-h-[90vh]">
              {selectedSolicitud && (
                <>
                  <DrawerHeader>
                    <DrawerTitle>Solicitud {selectedSolicitud.numero_expediente || selectedSolicitud.id}</DrawerTitle>
                    <DrawerDescription>
                      {getTramiteConfig(selectedSolicitud.categoria).titulo} - {selectedSolicitud.personas.nombre}
                    </DrawerDescription>
                  </DrawerHeader>
                  <div className="overflow-y-auto px-4 pb-4">
                    {/* Datos del Afiliado */}
                    <Card className="mb-4">
                      <CardHeader>
                        <CardTitle>Datos del Afiliado</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div>
                          <Label className="text-sm font-semibold">Nombre:</Label>
                          <p>{selectedSolicitud.personas.nombre}</p>
                        </div>
                        <div>
                          <Label className="text-sm font-semibold">DNI:</Label>
                          <p>{selectedSolicitud.personas.dni}</p>
                        </div>
                        {selectedSolicitud.personas.email && (
                          <div>
                            <Label className="text-sm font-semibold">Email:</Label>
                            <p>{selectedSolicitud.personas.email}</p>
                          </div>
                        )}
                        {selectedSolicitud.personas.telefono && (
                          <div>
                            <Label className="text-sm font-semibold">Teléfono:</Label>
                            <p>{selectedSolicitud.personas.telefono}</p>
                          </div>
                        )}
                        {selectedSolicitud.datos_adicionales?.provincia && (
                          <div>
                            <Label className="text-sm font-semibold">Provincia:</Label>
                            <p>{selectedSolicitud.datos_adicionales.provincia}</p>
                          </div>
                        )}
                        {selectedSolicitud.datos_adicionales?.delegacion && (
                          <div>
                            <Label className="text-sm font-semibold">Delegación:</Label>
                            <p>{selectedSolicitud.datos_adicionales.delegacion}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Checklist de Documentos */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Documentos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {loadingDocumentos ? (
                          <div className="flex items-center justify-center p-4">
                            <Loader2 className="h-6 w-6 animate-spin text-[#00613c]" />
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {getDocumentosEsperados(selectedSolicitud.categoria).map((tipoDoc) => {
                              const doc = documentosDetalle.find((d) => d.codigo_documento === tipoDoc)
                              const docConfig = getTramiteConfig(selectedSolicitud.categoria).documentos.find((d) => d.tipo === tipoDoc)
                              const tieneDocumento = !!doc
                              const estaValido = doc?.estado === "aprobado"

                              return (
                                <div
                                  key={tipoDoc}
                                  className="flex items-center justify-between p-3 border rounded-lg"
                                >
                                  <div className="flex items-center gap-3">
                                    {tieneDocumento ? (
                                      estaValido ? (
                                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                                      ) : (
                                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                                      )
                                    ) : (
                                      <XCircle className="h-5 w-5 text-gray-400" />
                                    )}
                                    <div>
                                      <div className="font-medium">
                                        {docConfig?.label || tipoDoc}
                                      </div>
                                      {doc && (
                                        <div className="text-sm text-gray-500">{doc.nombre_archivo}</div>
                                      )}
                                      {doc && doc.estado === "pendiente" && (
                                        <div className="text-xs text-yellow-600">Pendiente de revisión</div>
                                      )}
                                    </div>
                                  </div>
                                  {doc?.signedUrl && (
                                    <a
                                      href={doc.signedUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 text-[#00613c] hover:underline"
                                    >
                                      <ExternalLink className="h-4 w-4" />
                                      Ver
                                    </a>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Observaciones */}
                    {selectedSolicitud.observaciones && (
                      <Card className="mt-4 bg-yellow-50 border-yellow-200">
                        <CardHeader>
                          <CardTitle className="text-yellow-800">Observaciones</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-yellow-700">{selectedSolicitud.observaciones}</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                  <DrawerFooter className="flex-row gap-2 sm:gap-4">
                    <Dialog open={observarOpen} onOpenChange={setObservarOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          className="border-yellow-500 text-yellow-700 hover:bg-yellow-50"
                          disabled={!!processing}
                        >
                          <AlertCircle className="mr-2 h-4 w-4" />
                          Observar
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Observar Solicitud</DialogTitle>
                          <DialogDescription>
                            Indique el motivo y los documentos faltantes
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div>
                            <Label>Motivo</Label>
                            <Textarea
                              value={motivoObservacion}
                              onChange={(e) => setMotivoObservacion(e.target.value)}
                              placeholder="Explique el motivo de la observación..."
                              rows={4}
                            />
                          </div>
                          <div>
                            <Label>Documentos Faltantes</Label>
                            <div className="space-y-2 mt-2">
                              {getDocumentosEsperados(selectedSolicitud.categoria).map((tipoDoc) => {
                                const docConfig = getTramiteConfig(selectedSolicitud.categoria).documentos.find((d) => d.tipo === tipoDoc)
                                const tieneDocumento = documentosDetalle.some((d) => d.codigo_documento === tipoDoc)
                                return (
                                  <div key={tipoDoc} className="flex items-center gap-2">
                                    <Checkbox
                                      checked={faltantesObservacion.includes(tipoDoc)}
                                      onCheckedChange={(checked) => {
                                        if (checked) {
                                          setFaltantesObservacion([...faltantesObservacion, tipoDoc])
                                        } else {
                                          setFaltantesObservacion(
                                            faltantesObservacion.filter((f) => f !== tipoDoc),
                                          )
                                        }
                                      }}
                                      disabled={tieneDocumento}
                                    />
                                    <Label className={tieneDocumento ? "text-gray-400" : ""}>
                                      {docConfig?.label || tipoDoc}
                                      {tieneDocumento && " (Ya subido)"}
                                    </Label>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setObservarOpen(false)}>
                            Cancelar
                          </Button>
                          <Button
                            onClick={() => {
                              if (!motivoObservacion.trim()) {
                                toast.error("Debe indicar un motivo")
                                return
                              }
                              handleAccion("observar", motivoObservacion, faltantesObservacion)
                            }}
                            disabled={!!processing || !motivoObservacion.trim()}
                            className="bg-yellow-500 hover:bg-yellow-600"
                          >
                            {processing === selectedSolicitud.id ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Procesando...
                              </>
                            ) : (
                              "Observar"
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Dialog open={rechazarOpen} onOpenChange={setRechazarOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          className="border-red-500 text-red-700 hover:bg-red-50"
                          disabled={!!processing}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Rechazar
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Rechazar Solicitud</DialogTitle>
                          <DialogDescription>
                            Indique el motivo del rechazo
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                          <Label>Motivo</Label>
                          <Textarea
                            value={motivoRechazo}
                            onChange={(e) => setMotivoRechazo(e.target.value)}
                            placeholder="Explique el motivo del rechazo..."
                            rows={4}
                            className="mt-2"
                          />
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setRechazarOpen(false)}>
                            Cancelar
                          </Button>
                          <Button
                            onClick={() => {
                              if (!motivoRechazo.trim()) {
                                toast.error("Debe indicar un motivo")
                                return
                              }
                              handleAccion("rechazar", motivoRechazo)
                            }}
                            disabled={!!processing || !motivoRechazo.trim()}
                            variant="destructive"
                          >
                            {processing === selectedSolicitud.id ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Procesando...
                              </>
                            ) : (
                              "Rechazar"
                            )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Button
                      onClick={() => handleAccion("aprobar")}
                      disabled={!!processing}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {processing === selectedSolicitud.id ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Procesando...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Aprobar
                        </>
                      )}
                    </Button>
                  </DrawerFooter>
                </>
              )}
            </DrawerContent>
          </Drawer>
        </div>
      </main>
    </Layout>
  )
}


